import { ContactLines } from "@/app/components/contact";
import { DocItemView } from "@/app/components/document-item";
import type { DocFacts } from "@/lib/document-facts";
import type { Doc, ItemKind } from "@/lib/document-rules";
import { getWords, type Words } from "@/lib/document-words";
import { formatEntryPeriod, type EntryKind } from "@/lib/profile-rules";

type Props = { doc: Doc; facts: DocFacts };

// 완성한 문서의 내용. 저장한 파일과 같은 순서로 보여 준다.
export function DocBody({ doc, facts }: Props) {
  if (doc.type === "essay") {
    return doc.items.map((item, index) => (
      <DocItemView key={item.id} item={item} title={`${index + 1}. ${item.title}`} />
    ));
  }
  return doc.type === "resume" ? (
    <ResumeBody doc={doc} facts={facts} />
  ) : (
    <PortfolioBody doc={doc} facts={facts} />
  );
}

function ResumeBody({ doc, facts }: Props) {
  const { profile, skills, otherActivities, keywords } = facts;
  const words = getWords(doc.language);
  const entries = { facts, words };
  return (
    <>
      <Contact words={words} />
      <Lines title={words.keywords} lines={keywords.length > 0 ? [keywords.join(", ")] : []} />
      <Entries title={words.education} {...entries} kinds={["education"]} />
      <h2>{words.career}</h2>
      <EntryList {...entries} kinds={["career"]} />
      <Items doc={doc} kind="career" />
      {!doc.items.some((item) => item.kind === "career") &&
        !profile.entries.some((entry) => entry.kind === "career") && <p>해당하는 기록이 없습니다.</p>}
      <h2>{words.experience}</h2>
      <Items doc={doc} kind="experience" />
      <Others {...entries} />
      <Lines title={words.skills} lines={skills.length > 0 ? [skills.join(", ")] : []} />
      {otherActivities.length > 0 && (
        <p className="hints">
          이력서에 넣지 않은 활동: {otherActivities.map(({ title }) => title).join(", ")}
        </p>
      )}
    </>
  );
}

function PortfolioBody({ doc, facts }: Props) {
  const words = getWords(doc.language);
  const entries = { facts, words };
  return (
    <>
      <Contact words={words} />
      <Items doc={doc} kind="intro" />
      <h2>{words.strengths}</h2>
      <Items doc={doc} kind="strength" />
      <h2>{words.activities}</h2>
      <Items doc={doc} kind="activity" choices={facts.otherActivities} />
      <Lines
        title={words.otherActivities}
        lines={facts.otherActivities.map(({ title, period }) => `${title} (${period})`)}
      />
      <Entries title={words.education} {...entries} kinds={["education"]} />
      <Entries title={words.career} {...entries} kinds={["career"]} />
      <Others {...entries} />
      <Lines title={words.skills} lines={facts.skills.length > 0 ? [facts.skills.join(", ")] : []} />
    </>
  );
}

// 자격증, 어학, 수상. 활동에서 받은 상도 함께 보여 준다.
function Others({ facts, words }: EntriesProps) {
  return (
    <Lines
      title={words.others}
      lines={[
        ...entryLines(facts, words, ["certificate", "language", "award"]),
        ...facts.awards.map(({ title, activity }) => `${words.award} · ${title} (${activity})`),
      ]}
    />
  );
}

type ItemsProps = { doc: Doc; kind: ItemKind; choices?: DocFacts["otherActivities"] };

function Items({ doc, kind, choices }: ItemsProps) {
  return doc.items
    .filter((item) => item.kind === kind)
    .map((item) => (
      <DocItemView key={item.id} item={item} title={item.title} choices={choices} />
    ));
}

type EntriesProps = { facts: DocFacts; words: Words };

function Contact({ words }: { words: Words }) {
  return (
    <>
      <h2>{words.personal}</h2>
      <ContactLines />
    </>
  );
}

function entryLines({ profile }: DocFacts, words: Words, kinds: EntryKind[]) {
  return profile.entries
    .filter((entry) => kinds.includes(entry.kind))
    .map((entry) =>
      [
        kinds.length > 1 ? words[entry.kind] : "",
        formatEntryPeriod(entry, words.present),
        entry.title,
        entry.detail,
      ]
        .filter((text) => text)
        .join(" · "),
    );
}

function EntryList({ facts, words, kinds }: EntriesProps & { kinds: EntryKind[] }) {
  const lines = entryLines(facts, words, kinds);
  return lines.length > 0 && <LineList lines={lines} />;
}

type TitledProps = EntriesProps & { title: string; kinds: EntryKind[] };

function Entries({ title, facts, words, kinds }: TitledProps) {
  return <Lines title={title} lines={entryLines(facts, words, kinds)} />;
}

// 내용이 없으면 제목도 보여 주지 않는다.
function Lines({ title, lines }: { title: string; lines: string[] }) {
  if (lines.length === 0) return null;
  return (
    <>
      <h2>{title}</h2>
      <LineList lines={lines} />
    </>
  );
}

function LineList({ lines }: { lines: string[] }) {
  return (
    <ul className="facts">
      {lines.map((text, index) => (
        <li key={index}>{text}</li>
      ))}
    </ul>
  );
}
