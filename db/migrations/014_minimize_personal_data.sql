-- 개인정보를 꼭 필요한 만큼만 남긴다. 무엇을 왜 저장하는지는 docs/privacy.md에 있다.

-- 1. 로그인: 회원 번호와 전화번호 대신, 비밀키로 바꾼 되돌릴 수 없는 값만 저장한다.
DELETE FROM pending_signups;
ALTER TABLE user_logins RENAME COLUMN provider_user_id TO login_hash;
ALTER TABLE pending_signups RENAME COLUMN provider_user_id TO login_hash;
ALTER TABLE user_logins ADD CHECK (login_hash ~ '^[0-9a-f]{64}$');
ALTER TABLE pending_signups ADD CHECK (login_hash ~ '^[0-9a-f]{64}$');

-- 2. 이름과 연락처: 서버에 두지 않고 사용자의 브라우저에만 둔다.
ALTER TABLE profiles DROP COLUMN name, DROP COLUMN email, DROP COLUMN phone, DROP COLUMN link;
UPDATE proposals SET data = data - 'name' - 'email' - 'phone' - 'link' WHERE kind = 'profile';
-- 양식에서 이름과 연락처가 들어갈 칸. 값은 내려받을 때 브라우저가 보내 준다.
ALTER TABLE form_fields ADD COLUMN contact text CHECK (contact IN ('name', 'email', 'phone', 'link'));

-- 3. 일기의 사본: 고친 일기를 다시 분석할 때만 잠시 둔다.
UPDATE analyses SET content = NULL WHERE status = 'done';
UPDATE ai_runs SET error = NULL;

-- 4. 게스트의 AI 사용 횟수. 전체 횟수에는 누가 썼는지 적지 않는다.
ALTER TABLE users ADD COLUMN ai_day date, ADD COLUMN ai_turns integer NOT NULL DEFAULT 0;
CREATE TABLE guest_ai_days (
  day    date PRIMARY KEY,
  turns  integer NOT NULL
);
