ALTER TABLE documents
  ADD COLUMN language       text NOT NULL DEFAULT 'ko' CHECK (language IN ('ko', 'en')),
  -- 채용 공고. 활동을 고르고 강조할 점을 정하는 데만 쓴다.
  ADD COLUMN posting        text,
  -- 여러 기업의 문서를 한꺼번에 만들 때는 질문하지 않고 바로 쓴다.
  ADD COLUMN skip_questions boolean NOT NULL DEFAULT false,
  -- 사용자가 승인한 역량 키워드
  ADD COLUMN keywords       text[] NOT NULL DEFAULT '{}',
  -- 영문 문서에서 쓰는 이름의 번역: {"카페 아르바이트": "Part-time Barista"}
  ADD COLUMN translations   jsonb NOT NULL DEFAULT '{}';

-- 활동을 동기화해 새로 쓴 글. 사용자가 반영하기를 고르기 전까지 여기에 둔다.
ALTER TABLE document_items ADD COLUMN draft jsonb;

-- 내용을 채울 지원서 양식. 사용자가 지울 때까지 원본을 보관한다.
CREATE TABLE forms (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     bigint NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  name        text NOT NULL,
  format      text NOT NULL CHECK (format IN ('docx', 'hwpx')),
  data        bytea NOT NULL,
  target_job  text NOT NULL,
  company     text,
  status      text NOT NULL CHECK (status IN ('reading', 'done', 'failed')),
  message     text,
  run_id      uuid NOT NULL,
  started_at  timestamptz NOT NULL DEFAULT now(),
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX forms_user_idx ON forms (user_id, created_at DESC);

CREATE TABLE form_fields (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  form_id     bigint NOT NULL REFERENCES forms (id) ON DELETE CASCADE,
  position    integer NOT NULL,
  -- 양식에서 몇 번째 문단인지
  slot        integer NOT NULL,
  label       text NOT NULL,
  value       text NOT NULL,
  char_limit  integer,
  refs        text[] NOT NULL DEFAULT '{}',
  problem     text,
  UNIQUE (form_id, position)
);
