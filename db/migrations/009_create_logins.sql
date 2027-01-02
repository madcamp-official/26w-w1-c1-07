-- 로그인 수단. 한 사용자가 카카오와 전화번호를 모두 연결할 수 있다.
-- 전화번호 자체는 저장하지 않고, 카카오와 Firebase가 정한 회원 번호만 저장한다.
CREATE TABLE user_logins (
  provider          text NOT NULL CHECK (provider IN ('kakao', 'phone')),
  provider_user_id  text NOT NULL,
  user_id           bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at        timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (provider, provider_user_id),
  UNIQUE (user_id, provider)
);

-- 로그인 기록. 쿠키의 값을 그대로 두지 않고 해시만 저장해, DB가 새어도 로그인에 쓸 수 없게 한다.
CREATE TABLE sessions (
  token_hash  text PRIMARY KEY,
  user_id     bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at  timestamptz NOT NULL
);
CREATE INDEX sessions_user_id_idx ON sessions (user_id);

-- 본인 확인은 끝났지만 아직 약관에 동의하지 않은 사람. 동의하면 사용자가 된다.
CREATE TABLE pending_signups (
  token_hash        text PRIMARY KEY,
  provider          text NOT NULL,
  provider_user_id  text NOT NULL,
  expires_at        timestamptz NOT NULL
);

-- 약관에 동의한 시각과 그때의 약관
ALTER TABLE users ADD COLUMN agreed_at timestamptz, ADD COLUMN terms_version text;
