import "server-only";
import type { DocFacts } from "@/lib/document-facts";
import { getParagraphs, hasKorean, needsPeriod, type Doc, type DocItem } from "@/lib/document-rules";
import { getWords } from "@/lib/document-words";
import { line, type Block, type FileContent, type Para, type Row, type Run } from "@/lib/export/blocks";
import { formatEntryPeriod, type Contact, type EntryKind, type ProfileEntry } from "@/lib/profile-rules";

// AI가 쓴 항목. 확인이 필요한 문장은 제출하기 전에 눈에 띄도록 노랗게 칠한다.
const itemParas = (item: DocItem, options: Omit<Para, "runs"> = {}): Para[] =>
  getParagraphs(item).map(({ label, sentences }) => ({
    ...options,
    runs: [
      ...(label ? [{ text: `${label}  `, bold: true }] : []),
      ...sentences.map(({ text, problem }, i) => ({
        text: i > 0 ? ` ${text}` : text,
        check: problem !== null,
      })),
    ],
  }));
const toBlocks = (paras: Para[]): Block[] => paras.map((para) => ({ kind: "para", ...para }));

export function documentContent(doc: Doc, facts: DocFacts, contact: Contact): FileContent {
  const words = getWords(doc.language);
  const build = { resume, portfolio, essay }[doc.type];
  const { name } = contact;
  return {
    title: doc.type === "portfolio" && name ? `${name} ${words.portfolio}` : words[doc.type],
    blocks: markKorean(build(doc, facts, contact), doc.language === "en"),
  };
}

// 영문 문서에 남은 한국어 이름도 직접 고치도록 칠한다.
function markKorean(blocks: Block[], english: boolean): Block[] {
  if (!english) return blocks;
  const run = (item: Run): Run => ({ ...item, check: item.check || hasKorean(item.text) });
  const para = <T extends Para>(item: T): T => ({ ...item, runs: item.runs.map(run) });
  return blocks.map((block) => {
    if (block.kind === "para") return para(block);
    if (block.kind === "heading") return { ...block, runs: block.runs.map(run) };
    if (block.kind === "table") {
      return {
        ...block,
        rows: block.rows.map(({ left, right }) => ({ left: run(left), right: right.map(para) })),
      };
    }
    return block;
  });
}

const target = ({ company, targetJob }: Doc) =>
  line([company, targetJob].filter(Boolean).join(" · "), { center: true });
const contactOf = ({ email, phone, link }: Contact) =>
  [email, phone, link].filter((value) => value !== "").join("  |  ");

function essay(doc: Doc, _facts: DocFacts, person: Contact): Block[] {
  if (doc.language === "en") {
    const { name } = person;
    const contact = contactOf(person);
    return [
      target(doc),
      ...(contact ? [line([name, contact].filter(Boolean).join("  |  "), { center: true })] : []),
      line("Dear Hiring Manager,", { spacious: true }),
      ...doc.items.flatMap((item) => toBlocks(itemParas(item, { spacious: true }))),
      line("Sincerely,"),
      line(name || getWords("en").missingName, { check: !name }),
    ];
  }
  return [
    target(doc),
    ...doc.items.flatMap((item, i): Block[] => [
      { kind: "heading", runs: [{ text: `${i + 1}. ${item.title}` }] },
      ...toBlocks(itemParas(item, { spacious: true })),
    ]),
  ];
}

function resume(doc: Doc, facts: DocFacts, contact: Contact): Block[] {
  const words = getWords(doc.language);
  const { profile, skills, awards, keywords } = facts;
  // 내용이 없는 항목은 제목도 넣지 않는다.
  const block = (title: string, rows: Row[]): Block[] =>
    rows.length === 0 ? [] : [{ kind: "section", text: title }, { kind: "table", rows }];
  const bold = (text: string): Para => ({ runs: [{ text, bold: true }] });
  const entryRow = (entry: ProfileEntry): Row => ({
    left: { text: formatEntryPeriod(entry, words.present) },
    right: [bold(entry.title), ...(entry.detail ? [{ runs: [{ text: entry.detail }] }] : [])],
  });
  const itemRow = (item: DocItem): Row => ({
    left: { text: item.period ?? words.unknownPeriod, check: needsPeriod(item) },
    right: [bold(item.title), ...itemParas(item, { bullet: true })],
  });
  const entries = (kind: EntryKind) => profile.entries.filter((entry) => entry.kind === kind).map(entryRow);
  const items = (kind: DocItem["kind"]) => doc.items.filter((item) => item.kind === kind).map(itemRow);
  const foundAwards = awards.map(
    ({ title, activity, period }): Row => ({
      left: { text: period },
      right: [bold(title), { runs: [{ text: activity }] }],
    }),
  );

  return [
    target(doc),
    ...block(words.personal, [
      {
        left: { text: words.name },
        right: [{ runs: [{ text: contact.name || words.missingName, check: !contact.name }] }],
      },
      ...(["email", "phone", "link"] as const)
        .filter((key) => contact[key] !== "")
        .map((key): Row => ({ left: { text: words[key] }, right: [{ runs: [{ text: contact[key] }] }] })),
    ]),
    ...(keywords.length > 0
      ? [{ kind: "section", text: words.keywords } as Block, line(keywords.join(", "))]
      : []),
    ...block(words.education, entries("education")),
    ...block(words.career, [...entries("career"), ...items("career")]),
    ...block(words.experience, items("experience")),
    ...block(words.certificate, entries("certificate")),
    ...block(words.language, entries("language")),
    ...block(words.award, [...entries("award"), ...foundAwards]),
    ...(skills.length > 0 ? [{ kind: "section", text: words.skills } as Block, line(skills.join(", "))] : []),
  ];
}

function portfolio(doc: Doc, facts: DocFacts, person: Contact): Block[] {
  const words = getWords(doc.language);
  const { profile, skills, awards, otherActivities } = facts;
  const items = (kind: DocItem["kind"]) => doc.items.filter((item) => item.kind === kind);
  const contact = contactOf(person);
  const list = (title: string, lines: string[]): Block[] =>
    lines.length === 0 ? [] : [{ kind: "section", text: title }, ...lines.map((text) => line(text))];
  const entries = (...kinds: EntryKind[]) =>
    profile.entries
      .filter((entry) => kinds.includes(entry.kind))
      .map((entry) =>
        [formatEntryPeriod(entry, words.present), entry.title, entry.detail].filter(Boolean).join("  "),
      );
  return [
    target(doc),
    ...(contact ? [line(contact, { center: true })] : []),
    ...items("intro").flatMap((item): Block[] => [
      { kind: "section", text: words.intro },
      ...toBlocks(itemParas(item)),
    ]),
    { kind: "section", text: words.strengths },
    ...items("strength").flatMap((item): Block[] => [
      { kind: "heading", runs: [{ text: item.title }] },
      ...toBlocks(itemParas(item)),
    ]),
    { kind: "section", text: words.activities },
    ...items("activity").flatMap((item): Block[] => [
      {
        kind: "heading",
        runs: [
          { text: item.title },
          { text: `  ${item.period ?? words.unknownPeriod}`, small: true, check: needsPeriod(item) },
        ],
      },
      ...toBlocks(itemParas(item)),
    ]),
    ...list(
      words.otherActivities,
      otherActivities.map(({ title, period }) => `${title}  (${period})`),
    ),
    ...list(words.education, entries("education")),
    ...list(words.career, entries("career")),
    ...list(words.others, [
      ...entries("certificate", "language", "award"),
      ...awards.map(({ title, activity }) => `${title}  (${activity})`),
    ]),
    ...list(words.skills, skills.length > 0 ? [skills.join(", ")] : []),
  ];
}
