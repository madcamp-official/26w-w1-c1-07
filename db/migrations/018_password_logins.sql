-- 아이디와 비밀번호로 로그인하기. 아이디는 다른 로그인 수단처럼 login_hash에 되돌릴 수 없는 값으로만 둔다.
ALTER TABLE user_logins DROP CONSTRAINT user_logins_provider_check;
ALTER TABLE user_logins
  ADD CONSTRAINT user_logins_provider_check CHECK (provider IN ('kakao', 'phone', 'password')),
  -- 소금값을 섞은 scrypt 해시. 아이디로 로그인할 때만 있다.
  ADD COLUMN password_hash   text,
  -- 비밀번호를 계속 넣어 보며 알아내지 못하도록 틀린 횟수를 센다. 로그인에 성공하면 지운다.
  ADD COLUMN failures        integer NOT NULL DEFAULT 0,
  ADD COLUMN last_failed_at  timestamptz,
  ADD CONSTRAINT user_logins_password_check CHECK ((provider = 'password') = (password_hash IS NOT NULL));
ALTER TABLE pending_signups
  ADD COLUMN password_hash text,
  ADD CONSTRAINT pending_signups_password_check CHECK ((provider = 'password') = (password_hash IS NOT NULL));
