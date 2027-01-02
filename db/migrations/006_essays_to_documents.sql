-- 자기소개서뿐 아니라 이력서와 포트폴리오도 같은 표에 담는다.
ALTER TABLE essays RENAME TO documents;
ALTER TABLE essay_items RENAME TO document_items;
ALTER TABLE essay_questions RENAME TO document_questions;
ALTER TABLE essay_sentences RENAME TO document_sentences;
ALTER TABLE document_items RENAME COLUMN essay_id TO document_id;
ALTER TABLE document_questions RENAME COLUMN essay_item_id TO document_item_id;
ALTER TABLE document_sentences RENAME COLUMN essay_item_id TO document_item_id;
ALTER INDEX essays_user_idx RENAME TO documents_user_idx;
ALTER INDEX essay_questions_item_idx RENAME TO document_questions_item_idx;
UPDATE ai_runs SET step = replace(step, 'essay_', 'document_');

-- 문서의 종류. 지금까지 만든 것은 모두 자기소개서다.
ALTER TABLE documents ADD COLUMN type text NOT NULL DEFAULT 'essay'
  CHECK (type IN ('resume', 'portfolio', 'essay'));
ALTER TABLE documents ALTER COLUMN type DROP DEFAULT;

-- 항목의 종류. 종류에 따라 글의 모양과 놓이는 자리가 다르다.
--   essay: 자기소개서 항목
--   intro: 한 줄 소개, strength: 핵심 역량, activity: 대표 활동 (포트폴리오)
--   career: 경력, experience: 경험 (이력서)
ALTER TABLE document_items ADD COLUMN kind text NOT NULL DEFAULT 'essay'
  CHECK (kind IN ('essay', 'intro', 'strength', 'activity', 'career', 'experience'));
ALTER TABLE document_items ALTER COLUMN kind DROP DEFAULT;
-- 대표 활동, 경력, 경험이 어떤 활동인지. 기간을 보여 줄 때 쓴다.
ALTER TABLE document_items
  ADD COLUMN activity_id bigint REFERENCES activities (id) ON DELETE SET NULL;

-- 대표 활동의 소제목(상황, 역할, 행동, 결과, 배운 점)
ALTER TABLE document_sentences ADD COLUMN label text;
