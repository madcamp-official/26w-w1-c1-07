import "server-only";
import { isGuestSql } from "@/lib/ai/limit";
import { getPool } from "@/lib/db";
import { DELETE_DEMO_GROUPS } from "@/lib/demo/neighbors";
import { logError } from "@/lib/log";

// 쓰임이 끝난 정보를 지운다. instrumentation.ts가 한 시간마다 부른다.
const RULES: Record<string, string> = {
  "지난 로그인": "DELETE FROM sessions WHERE expires_at <= now()",
  "마치지 않은 가입": "DELETE FROM pending_signups WHERE expires_at <= now()",
  // 로그인 기록이 끝난 게스트는 본인도 다시 들어올 수 없다.
  "떠난 게스트": `DELETE FROM users u WHERE ${isGuestSql("u")}
    AND u.created_at < now() - interval '1 hour'
    AND NOT EXISTS (SELECT 1 FROM sessions s WHERE s.user_id = u.id)`,
  "예시 친구만 남은 그룹": DELETE_DEMO_GROUPS,
  "읽지 못한 파일의 원본": `UPDATE uploads SET data = NULL
    WHERE data IS NOT NULL AND created_at < now() - interval '1 day'`,
  // 파일 이름에는 본명이 들어 있는 일이 많다.
  "다 처리한 파일": `DELETE FROM uploads u WHERE status <> 'running'
    AND created_at < now() - interval '1 day'
    AND NOT EXISTS (SELECT 1 FROM proposals p WHERE p.upload_id = u.id AND p.status = 'pending')`,
  "AI 실행 기록": "DELETE FROM ai_runs WHERE created_at < now() - interval '30 days'",
};

export async function cleanUp() {
  for (const [name, sql] of Object.entries(RULES)) {
    // 하나가 실패해도 나머지는 지운다.
    await getPool().query(sql).catch((error) => logError(`${name} 지우기 실패`, error));
  }
}
