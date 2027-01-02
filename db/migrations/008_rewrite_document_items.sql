-- 항목을 쓰기 시작한 시각. 그 뒤에 활동을 고쳤으면 글을 다시 쓸지 물어본다.
ALTER TABLE document_items ADD COLUMN written_at timestamptz;
UPDATE document_items SET written_at = now();
-- 항목을 다시 쓰지 못했을 때의 안내. 성공하면 NULL로 되돌린다.
ALTER TABLE documents ADD COLUMN notice text;
