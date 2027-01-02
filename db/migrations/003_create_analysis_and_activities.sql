-- 일기 한 편의 분석 상태. 일기마다 한 줄만 있으므로 diary_id가 기본 키다.
CREATE TABLE analyses (
  diary_id    bigint PRIMARY KEY REFERENCES diaries (id) ON DELETE CASCADE,
  -- running: 분석 중, done: 끝남, failed: 실패, stale: 분석한 뒤 일기가 바뀜
  status      text NOT NULL CHECK (status IN ('running', 'done', 'failed', 'stale')),
  -- 실행할 때마다 새로 붙는 번호. 늦게 끝난 예전 분석이 새 결과를 덮어쓰지 못하게 한다.
  run_id      uuid NOT NULL,
  started_at  timestamptz NOT NULL DEFAULT now(),
  -- 아직 답하지 않은 질문 목록
  questions   jsonb NOT NULL DEFAULT '[]',
  -- 질문에 답하거나 건너뛴 횟수
  round       integer NOT NULL DEFAULT 0
);

-- 질문과 답변. 답변이 NULL이면 건너뛴 것이다.
CREATE TABLE diary_answers (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  diary_id    bigint NOT NULL REFERENCES diaries (id) ON DELETE CASCADE,
  question    text NOT NULL,
  answer      text,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX diary_answers_diary_idx ON diary_answers (diary_id, id);

-- AI의 제안. 사용자가 승인하기 전에는 활동이 아니다.
CREATE TABLE proposals (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  diary_id    bigint NOT NULL REFERENCES diaries (id) ON DELETE CASCADE,
  kind        text NOT NULL CHECK (kind IN ('activity', 'story')),
  data        jsonb NOT NULL,
  status      text NOT NULL DEFAULT 'pending'
              CHECK (status IN ('pending', 'collected', 'dismissed')),
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX proposals_diary_idx ON proposals (diary_id, id);

-- 사용자가 승인한 활동. 포트폴리오는 여기 있는 것만 사용한다.
CREATE TABLE activities (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id       bigint NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  -- 직접 입력한 활동은 일기가 없으므로 NULL일 수 있다.
  diary_id      bigint REFERENCES diaries (id) ON DELETE CASCADE,
  title         text NOT NULL CHECK (title ~ '\S'),
  -- '2026-10'처럼 날짜를 모를 수 있어서 date가 아니라 text로 저장한다.
  period_start  text CHECK (period_start ~ '^\d{4}(-\d{2}(-\d{2})?)?$'),
  period_end    text CHECK (period_end ~ '^\d{4}(-\d{2}(-\d{2})?)?$'),
  ongoing       boolean NOT NULL DEFAULT false,
  skills        text[] NOT NULL DEFAULT '{}',
  traits        text[] NOT NULL DEFAULT '{}',
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX activities_user_idx ON activities (user_id, created_at DESC, id DESC);
CREATE INDEX activities_diary_idx ON activities (diary_id);

-- 활동의 칸. 칸마다 번호가 있어서, 나중에 문장이 어느 칸을 근거로 썼는지 연결할 수 있다.
CREATE TABLE activity_fields (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  activity_id  bigint NOT NULL REFERENCES activities (id) ON DELETE CASCADE,
  field        text NOT NULL CHECK (field IN
               ('role', 'situation', 'reason', 'action', 'difficulty', 'result', 'learned')),
  position     integer NOT NULL,
  value        text NOT NULL CHECK (value ~ '\S'),
  -- 근거가 된 원문. 사용자가 직접 쓴 칸은 NULL이다.
  quote        text,
  source       text NOT NULL CHECK (source IN ('diary', 'answer', 'manual')),
  UNIQUE (activity_id, position)
);

-- 승인한 이야기 소재. 자기소개서의 성장과정, 성격, 지원동기에 사용한다.
CREATE TABLE stories (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     bigint NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  diary_id    bigint REFERENCES diaries (id) ON DELETE CASCADE,
  type        text NOT NULL CHECK (type IN ('가치관', '성격', '계기', '직무 관심')),
  value       text NOT NULL CHECK (value ~ '\S'),
  quote       text,
  source      text NOT NULL CHECK (source IN ('diary', 'answer', 'manual')),
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX stories_user_idx ON stories (user_id, created_at DESC, id DESC);
CREATE INDEX stories_diary_idx ON stories (diary_id);

-- AI 실행 기록. 비용과 오류를 확인하는 데 쓴다. 일기 내용은 저장하지 않는다.
CREATE TABLE ai_runs (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id        bigint REFERENCES users (id) ON DELETE CASCADE,
  step           text NOT NULL,
  model          text NOT NULL,
  ok             boolean NOT NULL,
  input_tokens   integer,
  output_tokens  integer,
  duration_ms    integer NOT NULL,
  error          text,
  created_at     timestamptz NOT NULL DEFAULT now()
);
