import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { CodeForm } from "@/app/components/code-dialog";
import { ViewSettings } from "@/app/components/paper-mood";
import { CopyCode, LeaveButton, SettingsPanel } from "@/app/components/settings-panel";
import { exportUrl } from "@/lib/api-client";
import { getCurrentUserId } from "@/lib/current-user";
import { EXPORT_FORMATS, type ExportFormat } from "@/lib/export/blocks";
import { listFriends, listGroups } from "@/lib/forest";
import { treeName } from "@/lib/forest-rules";
import { getActivityCount, getSettings } from "@/lib/tree";

async function Settings() {
  await connection();
  const userId = await getCurrentUserId();
  const [{ friendCode, ...settings }, activityCount, friends, groups] = await Promise.all([
    getSettings(userId),
    getActivityCount(userId),
    listFriends(userId),
    listGroups(userId),
  ]);
  return (
    <>
      <SettingsPanel {...settings} activityCount={activityCount} />
      <h2>친구와 그룹</h2>
      <p>
        내 친구 코드: <CopyCode code={friendCode} />
      </p>
      <div className="card">
        <CodeForm />
      </div>
      <h3>그룹</h3>
      {groups.length === 0 && <p>참여한 그룹이 없습니다.</p>}
      <ul className="diary-list">
        {groups.map(({ id, name, code, members }) => (
          <li key={id} className="between">
            <span>
              <Link href={`/forest/groups/${id}`}>{name}</Link> {members}명{" "}
              {code && (
                <>
                  그룹 코드: <CopyCode code={code} />
                </>
              )}
            </span>
            <LeaveButton kind="group" id={id} name={name} />
          </li>
        ))}
      </ul>
      <h3>친구</h3>
      {friends.length === 0 && <p>추가한 친구가 없습니다.</p>}
      <ul className="diary-list">
        {friends.map((friend) => (
          <li key={friend.id} className="between">
            <Link href={`/forest/${friend.id}`}>{treeName(friend)}</Link>
            <LeaveButton kind="friend" id={friend.id} name={treeName(friend)} />
          </li>
        ))}
      </ul>
    </>
  );
}

export default function SettingsPage() {
  return (
    <main>
      <h1>환경 설정</h1>
      <p>
        <Link href="/profile">내 정보와 계정</Link> · <a href="/tour">요정과 숲 구경 다시 하기</a>
      </p>
      <ViewSettings />
      <Suspense fallback={<p>설정을 불러오는 중...</p>}>
        <Settings />
      </Suspense>
      <h2>기록 가져오기와 내보내기</h2>
      <p>
        <Link href="/upload">파일에서 기록 가져오기</Link>
      </p>
      <p>일기와 활동, 내 정보를 파일 하나로 저장합니다. 서버에 없는 이름과 연락처는 들어가지 않습니다.</p>
      <div className="actions">
        {Object.entries(EXPORT_FORMATS).map(([format, label]) => (
          <a key={format} className="button-link" href={exportUrl(format as ExportFormat)} download>
            {label}로 저장
          </a>
        ))}
      </div>
    </main>
  );
}
