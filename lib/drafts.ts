import "server-only";
import { companyQuestion } from "@/lib/ai/plan-document";
import {
  checkSentences,
  writeItem,
  type ItemSpec,
  type Sentence,
  type Target,
} from "@/lib/ai/write-document";
import { checkByCode } from "@/lib/document-checks";
import { MOTIVATION_TITLES } from "@/lib/document-rules";
import type { Material } from "@/lib/materials";

// 글을 쓰고 검사하는 과정. 문서와 내 양식 채우기가 함께 쓴다.
export type WriteJob = ItemSpec & {
  id: string;
  refs: string[] | null;
  focus: string | null;
  // 동기화할 때만 있다. 지금 글의 문장과, 사용자가 직접 고친 글인지
  current?: { sentences: string[]; edited: boolean };
};
export type ItemMaterial = Material & { itemId?: string };
export type CheckedSentence = Sentence & { problem: string | null };

export type Draft = {
  item: WriteJob;
  materials: Material[];
  sentences: Sentence[];
  // 문장 번호 → 확인이 필요한 이유
  problems: Map<number, string>;
  tooLong: string | null;
};

// 항목을 동시에 쓰고 검사한다. 쓰지 못한 항목은 결과에서 빠진다.
export async function writeDrafts(
  target: Target,
  todo: WriteJob[],
  items: WriteJob[],
  all: ItemMaterial[],
  options: { best?: boolean } = {},
) {
  const others = (item: WriteJob) =>
    items
      .filter((other) => other.id !== item.id)
      .map((other) => ({ title: other.title, focus: other.focus ?? "" }));
  const specOf = (item: WriteJob) => ({ ...item, focus: item.focus ?? "" });

  // 1. 항목을 동시에 쓴다. 하나가 실패해도 나머지는 계속한다.
  const results = await Promise.allSettled(
    todo.map(async (item): Promise<Draft> => {
      const materials = all.filter(
        (material) => item.refs?.includes(material.group) || material.itemId === item.id,
      );
      const sentences =
        materials.length === 0
          ? [] // 재료가 없으면 지어내지 않고 비워 둔다.
          : await writeItem(target, specOf(item), materials, others(item), {
              ...options,
              current: item.current?.sentences,
            });
      return { item, materials, sentences, problems: new Map(), tooLong: null };
    }),
  );
  const drafts = results.flatMap((result) =>
    result.status === "fulfilled" ? [result.value] : [],
  );

  // 2. 코드와 Sol이 검사한다.
  await checkDrafts(target, drafts);

  // 3. 문제가 있는 항목만 한 번 고쳐 쓰고 다시 검사한다.
  const rewritten = await Promise.all(
    drafts
      .filter((draft) => draft.problems.size > 0 || draft.tooLong)
      .map(async (draft) => {
        const problems = [
          ...[...draft.problems].map(([index, reason]) => ({ index, reason })),
          ...(draft.tooLong ? [{ index: null, reason: draft.tooLong }] : []),
        ];
        try {
          draft.sentences = await writeItem(
            target,
            specOf(draft.item),
            draft.materials,
            others(draft.item),
            { ...options, previous: { sentences: draft.sentences, problems } },
          );
          return [draft];
        } catch {
          return []; // 고쳐 쓰지 못하면 처음 글을 확인 필요 표시와 함께 남긴다.
        }
      }),
  );
  await checkDrafts(target, rewritten.flat());
  return drafts;
}

// 저장할 문장. 확인할 이유와, 쓰지 못한 부분의 빈자리를 더한다.
export function toCheckedSentences(draft: Draft, target: Target): CheckedSentence[] {
  const sentences = draft.sentences.map((sentence, index) => ({
    ...sentence,
    problem: draft.problems.get(index) ?? null,
  }));
  // 동기화한 글에는 빈자리를 새로 만들지 않는다. 이미 사용자가 확인했다.
  return draft.item.current ? sentences : [...sentences, ...placeholders(draft, target)];
}

// 기록이 없어 쓰지 못한 부분을 지어내지 않고 빈자리로 표시한다.
function placeholders({ item, materials, sentences }: Draft, target: Target) {
  const english = target.language === "en";
  const make = (text: string, problem: string) => [
    { text, label: null, newParagraph: sentences.length > 0, refs: [], problem },
  ];
  if (sentences.length === 0) {
    return make(
      english ? `[Check: ${item.title}]` : `[확인 필요: ${item.title}에 쓸 내용]`,
      "이 항목에 쓸 기록이 없습니다. 직접 쓰거나 활동을 더 모아 주세요.",
    );
  }
  const hasReason =
    target.company !== null &&
    materials.some(({ text }) => text.startsWith(companyQuestion(target.company ?? "")));
  if (item.kind === "essay" && MOTIVATION_TITLES.includes(item.title) && !hasReason) {
    return make(
      english ? "[Check: why this company]" : "[확인 필요: 이 회사를 고른 이유]",
      "회사를 고른 이유는 직접 써 주세요.",
    );
  }
  return [];
}

// 문장의 근거를 모은다. 활동의 칸을 근거로 썼으면 그 활동의 이름과 기간도 함께 넣는다.
function evidenceOf(sentence: Sentence, materials: Material[]) {
  const used = materials.filter(({ ref }) => sentence.refs.includes(ref));
  const groups = new Set(used.map(({ group }) => group));
  return materials.filter((material) => used.includes(material) || groups.has(material.ref));
}

// 사용자가 직접 쓴 문장을 그대로 둔 것이면 근거를 따지지 않는다.
const isOwn = ({ item }: Draft, text: string) =>
  item.current?.edited === true && item.current.sentences.some((own) => own.includes(text));

async function checkDrafts(target: Target, drafts: Draft[]) {
  const targetText = `${target.targetJob} ${target.company ?? ""}`;
  for (const draft of drafts) {
    draft.problems = new Map();
    draft.tooLong = null;
    const found = checkByCode(
      draft.sentences.map((sentence) => ({
        ...sentence,
        evidence: evidenceOf(sentence, draft.materials).map(({ text }) => text),
      })),
      draft.item.charLimit,
      targetText,
      target.language === "en",
    );
    for (const { index, reason } of found) {
      if (index === null) draft.tooLong = reason;
      else if (!isOwn(draft, draft.sentences[index].text)) draft.problems.set(index, reason);
    }
  }

  const flat = drafts.flatMap((draft) =>
    draft.sentences
      .map((sentence, index) => ({ draft, sentence, index }))
      .filter(({ sentence }) => !isOwn(draft, sentence.text)),
  );
  let reasons: (string | null)[];
  try {
    reasons = await checkSentences(
      target,
      flat.map(({ draft, sentence }) => ({
        text: sentence.text,
        evidence: evidenceOf(sentence, draft.materials),
      })),
    );
  } catch {
    // 검사하지 못한 문장을 통과한 것처럼 보여 주지 않는다.
    reasons = flat.map(() => "사실 검사를 하지 못했습니다. 직접 확인해 주세요.");
  }
  flat.forEach(({ draft, index }, i) => {
    const reason = reasons[i];
    if (reason && !draft.problems.has(index)) draft.problems.set(index, reason);
  });
}
