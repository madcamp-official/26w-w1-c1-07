import "server-only";
import { listActivities } from "@/lib/activities";
import { formatPeriod } from "@/lib/activity-rules";
import { getPool } from "@/lib/db";
import { TRAITS_EN, hasKorean, type Doc } from "@/lib/document-rules";
import { localizePeriod } from "@/lib/documents";
import { getProfile } from "@/lib/profile";
import type { Profile } from "@/lib/profile-rules";

// 문서에서 AI가 쓰지 않는 부분. 내 정보와 활동에서 그대로 가져오므로 사실이 달라지지 않는다.
// 영문 문서에서는 만들 때 준비한 번역을 쓰고, 번역이 없는 이름은 한글로 남긴다.
export type DocFacts = {
  profile: Profile;
  skills: string[];
  awards: { title: string; activity: string; period: string }[];
  // 이 문서에서 따로 다루지 않은 활동
  otherActivities: { id: string; title: string; period: string }[];
  // 이력서에 넣기로 한 역량 키워드
  keywords: string[];
  // 영문 문서에 남은 한국어 이름
  koreanNames: string[];
};

export async function getDocFacts(userId: string, doc: Doc): Promise<DocFacts> {
  const [profile, activities, refs] = await Promise.all([
    getProfile(userId),
    listActivities(userId),
    getPool().query<{ ref: string }>(
      `SELECT DISTINCT unnest(refs) AS ref FROM document_items
        WHERE document_id = $1 AND kind IN ('activity', 'career', 'experience')`,
      [doc.id],
    ),
  ]);
  const english = doc.language === "en";
  const translate = (text: string) => (english ? (doc.translations[text] ?? text) : text);
  const periodOf = (activity: Parameters<typeof formatPeriod>[0]) =>
    localizePeriod(formatPeriod(activity), doc.language);
  const used = new Set(refs.rows.map(({ ref }) => ref));
  // 내 정보에 이미 쓴 상은 두 번 넣지 않는다. 상 이름만 같고 대회가 다른 경우는 남긴다.
  const known = profile.entries.filter(({ kind }) => kind === "award");
  const isKnown = (activity: string, award: string) =>
    known.some(({ title, detail }) => {
      const text = `${title} ${detail}`;
      return (title === award && !detail) || (text.includes(award) && text.includes(activity));
    });
  const facts = {
    profile: {
      ...profile,
      entries: profile.entries.map((entry) => ({
        ...entry,
        title: translate(entry.title),
        detail: translate(entry.detail),
      })),
    },
    skills: [...new Set(activities.flatMap((activity) => activity.skills.map(translate)))],
    awards: activities.flatMap((activity) =>
      activity.fields
        .filter(({ field, value }) => field === "award" && !isKnown(activity.title, value))
        .map(({ value }) => ({
          title: translate(value),
          activity: translate(activity.title),
          period: periodOf(activity),
        })),
    ),
    otherActivities: activities
      .filter((activity) => !used.has(`A${activity.id}`))
      .map((activity) => ({
        id: activity.id,
        title: translate(activity.title),
        period: periodOf(activity),
      })),
    keywords: doc.keywords.map((name) => (english ? (TRAITS_EN[name] ?? name) : name)),
  };
  const names = [
    doc.targetJob,
    doc.company ?? "",
    ...facts.profile.entries.flatMap(({ title, detail }) => [title, detail]),
    ...(doc.type === "essay" ? [] : facts.skills),
    ...(doc.type === "essay" ? [] : facts.awards.flatMap(({ title, activity }) => [title, activity])),
    ...(doc.type === "portfolio" ? facts.otherActivities.map(({ title }) => title) : []),
    ...doc.items.map(({ title }) => title),
  ];
  return {
    ...facts,
    koreanNames: english && doc.type !== "essay" ? [...new Set(names.filter(hasKorean))] : [],
  };
}
