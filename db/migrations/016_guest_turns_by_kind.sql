-- 게스트의 횟수를 일기, 문서, 그 밖의 AI로 나누어 센다.
ALTER TABLE users RENAME COLUMN ai_turns TO guest_others;
ALTER TABLE users
  ADD COLUMN guest_diaries   integer NOT NULL DEFAULT 0,
  ADD COLUMN guest_documents integer NOT NULL DEFAULT 0;
