-- 달력에 적는 예정일과 목표
CREATE TABLE plans (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     bigint NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  kind        text NOT NULL CHECK (kind IN ('event', 'goal')),
  title       text NOT NULL CHECK (title ~ '\S'),
  date        date NOT NULL,
  done        boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX plans_user_idx ON plans (user_id, date);

-- 지원하려는 활동과 그 결과
CREATE TABLE applications (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     bigint NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  title       text NOT NULL CHECK (title ~ '\S'),
  organizer   text NOT NULL DEFAULT '',
  url         text CHECK (url ~ '^https?://'),
  deadline    date,
  status      text NOT NULL DEFAULT 'interested'
              CHECK (status IN ('interested', 'applied', 'accepted', 'rejected')),
  note        text NOT NULL DEFAULT '',
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX applications_user_idx ON applications (user_id, created_at DESC);

-- 활동 추천. 사용자마다 마지막 결과 하나만 둔다.
CREATE TABLE recommendations (
  user_id     bigint PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  prompt      text NOT NULL,
  status      text NOT NULL CHECK (status IN ('running', 'done', 'failed')),
  run_id      uuid NOT NULL,
  started_at  timestamptz NOT NULL DEFAULT now(),
  results     jsonb NOT NULL DEFAULT '[]'
);
