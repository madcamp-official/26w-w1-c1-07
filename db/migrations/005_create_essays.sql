-- 자기소개서 한 부
CREATE TABLE essays (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     bigint NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  target_job  text NOT NULL CHECK (target_job ~ '\S'),
  company     text,
  -- planning: 활동을 나누고 질문을 만드는 중, asking: 답변을 기다림, writing: 쓰는 중
  status      text NOT NULL CHECK (status IN ('planning', 'asking', 'writing', 'done', 'failed')),
  run_id      uuid NOT NULL,
  started_at  timestamptz NOT NULL DEFAULT now(),
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX essays_user_idx ON essays (user_id, created_at DESC, id DESC);

-- 자기소개서의 항목(성장과정, 지원동기 등). 나중에 기업의 문항도 여기에 넣을 수 있다.
CREATE TABLE essay_items (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  essay_id    bigint NOT NULL REFERENCES essays (id) ON DELETE CASCADE,
  position    integer NOT NULL,
  title       text NOT NULL,
  guide       text NOT NULL,
  char_limit  integer NOT NULL CHECK (char_limit > 0),
  -- AI가 고른 재료의 번호와 강조할 점. 예: {A3,S5}
  refs        text[],
  focus       text,
  -- 사용자가 직접 고친 글. NULL이면 essay_sentences의 문장을 쓴다.
  content     text,
  UNIQUE (essay_id, position)
);

-- 추가 질문과 답변. 답변이 NULL이면 건너뛴 것이다.
CREATE TABLE essay_questions (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  essay_item_id  bigint NOT NULL REFERENCES essay_items (id) ON DELETE CASCADE,
  position       integer NOT NULL,
  question       text NOT NULL,
  -- 답변을 저장할 곳. 활동의 칸 또는 이야기 소재이고, 둘 다 NULL이면 이 문서에만 쓴다.
  activity_id    bigint REFERENCES activities (id) ON DELETE SET NULL,
  field          text,
  story_type     text,
  answer         text
);
CREATE INDEX essay_questions_item_idx ON essay_questions (essay_item_id);

-- AI가 쓴 문장. 문장마다 근거의 번호와 검사 결과를 함께 저장한다.
CREATE TABLE essay_sentences (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  essay_item_id  bigint NOT NULL REFERENCES essay_items (id) ON DELETE CASCADE,
  position       integer NOT NULL,
  text           text NOT NULL CHECK (text ~ '\S'),
  new_paragraph  boolean NOT NULL DEFAULT false,
  -- 근거의 번호. F: 활동의 칸, A: 활동의 이름과 기간, S: 이야기 소재, Q: 이 문서의 답변
  refs           text[] NOT NULL DEFAULT '{}',
  -- NULL이면 검사를 통과한 문장, 아니면 확인이 필요한 이유
  problem        text,
  UNIQUE (essay_item_id, position)
);
