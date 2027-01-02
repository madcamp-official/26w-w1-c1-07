-- 수상 칸을 더한다.
ALTER TABLE activity_fields DROP CONSTRAINT activity_fields_field_check;
ALTER TABLE activity_fields ADD CONSTRAINT activity_fields_field_check CHECK (field IN
  ('role', 'situation', 'reason', 'action', 'difficulty', 'result', 'award', 'learned'));
-- file: 올린 파일에서 찾은 내용
ALTER TABLE activity_fields DROP CONSTRAINT activity_fields_source_check;
ALTER TABLE activity_fields ADD CONSTRAINT activity_fields_source_check
  CHECK (source IN ('diary', 'file', 'answer', 'manual'));
ALTER TABLE stories DROP CONSTRAINT stories_source_check;
ALTER TABLE stories ADD CONSTRAINT stories_source_check
  CHECK (source IN ('diary', 'file', 'answer', 'manual'));

ALTER TABLE activities
  ADD COLUMN category     text,
  -- 희망 직무와 맞는지. job_fit_for는 그때의 희망 직무다. 직무를 바꾸면 다시 계산한다.
  ADD COLUMN job_fit      boolean,
  ADD COLUMN job_fit_for  text,
  -- 특성을 정할 때 본 활동의 updated_at. 그 뒤에 활동을 고쳤으면 다시 정한다.
  ADD COLUMN traits_at    timestamptz,
  ADD COLUMN traits_run   timestamptz,
  -- 일기의 사실이 바뀌어 다시 수집하기를 기다리는 활동. 목록과 문서에서 빠진다.
  ADD COLUMN withdrawn_at timestamptz;

-- 올린 파일. data는 내용을 읽은 뒤 지운다.
CREATE TABLE uploads (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     bigint NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  name        text NOT NULL,
  format      text NOT NULL,
  data        bytea,
  status      text NOT NULL CHECK (status IN ('running', 'done', 'failed')),
  message     text,
  run_id      uuid NOT NULL,
  started_at  timestamptz NOT NULL DEFAULT now(),
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX uploads_user_idx ON uploads (user_id, created_at DESC);

-- 제안은 일기나 파일 가운데 하나에서 나온다.
ALTER TABLE proposals
  ALTER COLUMN diary_id DROP NOT NULL,
  ADD COLUMN upload_id   bigint REFERENCES uploads (id) ON DELETE CASCADE,
  ADD COLUMN activity_id bigint REFERENCES activities (id) ON DELETE SET NULL,
  ADD COLUMN story_id    bigint REFERENCES stories (id) ON DELETE SET NULL,
  ADD CONSTRAINT proposals_from_check CHECK (num_nonnulls(diary_id, upload_id) = 1);
ALTER TABLE proposals DROP CONSTRAINT proposals_kind_check;
ALTER TABLE proposals ADD CONSTRAINT proposals_kind_check
  CHECK (kind IN ('activity', 'story', 'profile'));
CREATE INDEX proposals_upload_idx ON proposals (upload_id, id);
UPDATE proposals p SET activity_id = a.id FROM activities a
 WHERE p.kind = 'activity' AND p.status = 'collected'
   AND a.diary_id = p.diary_id AND a.title = p.data ->> 'title';
UPDATE proposals p SET story_id = s.id FROM stories s
 WHERE p.kind = 'story' AND p.status = 'collected'
   AND s.diary_id = p.diary_id AND s.value = p.data ->> 'value';

-- 분석할 때 읽은 일기. 일기를 고치면 이 내용과 비교해 사실이 달라졌는지 본다.
ALTER TABLE analyses ADD COLUMN content text;
UPDATE analyses SET content = d.content FROM diaries d
 WHERE d.id = analyses.diary_id AND analyses.status = 'done';

CREATE TABLE diary_attachments (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  diary_id    bigint NOT NULL REFERENCES diaries (id) ON DELETE CASCADE,
  name        text NOT NULL,
  format      text NOT NULL,
  data        bytea NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX diary_attachments_diary_idx ON diary_attachments (diary_id, id);
