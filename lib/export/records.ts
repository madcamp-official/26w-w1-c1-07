import "server-only";
import { listActivities, listStories } from "@/lib/activities";
import { FIELD_LABELS, formatPeriod } from "@/lib/activity-rules";
import { getPool } from "@/lib/db";
import { line, type Block, type FileContent } from "@/lib/export/blocks";
import { formatDateTime } from "@/lib/format";
import { getProfile } from "@/lib/profile";
import { ENTRY_KINDS, formatEntryPeriod } from "@/lib/profile-rules";

// 서비스에 저장한 기록 전체
export async function recordsContent(userId: string): Promise<FileContent> {
  const [profile, activities, stories, diaries] = await Promise.all([
    getProfile(userId),
    listActivities(userId, 5000),
    listStories(userId, 5000),
    getPool().query<{ content: string; createdAt: Date }>(
      `SELECT content, created_at AS "createdAt" FROM diaries WHERE user_id = $1 ORDER BY created_at, id`,
      [userId],
    ),
  ]);
  const section = (text: string): Block => ({ kind: "section", text });
  return {
    title: "나의 기록",
    blocks: [
      section("내 정보"),
      ...(profile.targetJob ? [line(`희망 직무: ${profile.targetJob}`)] : []),
      ...profile.entries.map((entry) =>
        line(
          [ENTRY_KINDS[entry.kind].label, formatEntryPeriod(entry), entry.title, entry.detail]
            .filter(Boolean)
            .join("  "),
        ),
      ),
      section(`활동 ${activities.length}개`),
      ...activities.flatMap((activity): Block[] => [
        {
          kind: "heading",
          runs: [{ text: activity.title }, { text: `  ${formatPeriod(activity)}`, small: true }],
        },
        ...activity.fields.map(
          ({ field, value }): Block => ({
            kind: "para",
            runs: [{ text: `${FIELD_LABELS[field]}  `, bold: true }, { text: value }],
          }),
        ),
        ...(activity.skills.length > 0 ? [line(`기술: ${activity.skills.join(", ")}`)] : []),
      ]),
      section("이야기 소재"),
      ...stories.map(({ type, value }) => line(`${type}: ${value}`)),
      section(`일기 ${diaries.rows.length}편`),
      ...diaries.rows.flatMap(({ content, createdAt }): Block[] => [
        { kind: "heading", runs: [{ text: formatDateTime(createdAt) }] },
        ...content
          .split("\n")
          .filter((text) => text.trim() !== "")
          .map((text) => line(text)),
      ]),
    ],
  };
}
