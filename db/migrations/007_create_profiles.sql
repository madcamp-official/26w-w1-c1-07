-- 내 정보. 문서의 인적 사항에만 쓰고 AI에게는 보내지 않는다. 사용자마다 한 줄이다.
CREATE TABLE profiles (
  user_id     bigint PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  name        text NOT NULL DEFAULT '',
  email       text NOT NULL DEFAULT '',
  phone       text NOT NULL DEFAULT '',
  link        text NOT NULL DEFAULT '',
  target_job  text NOT NULL DEFAULT '',
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- 학력, 경력, 자격증, 어학, 수상. 여러 개를 넣을 수 있어 표를 나눈다.
CREATE TABLE profile_entries (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id       bigint NOT NULL REFERENCES profiles (user_id) ON DELETE CASCADE,
  kind          text NOT NULL
                CHECK (kind IN ('education', 'career', 'certificate', 'language', 'award')),
  position      integer NOT NULL,
  title         text NOT NULL CHECK (title ~ '\S'),
  detail        text NOT NULL DEFAULT '',
  period_start  text CHECK (period_start ~ '^\d{4}(-\d{2}(-\d{2})?)?$'),
  period_end    text CHECK (period_end ~ '^\d{4}(-\d{2}(-\d{2})?)?$'),
  UNIQUE (user_id, position)
);
