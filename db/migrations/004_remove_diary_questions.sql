-- 추가 질문은 일기를 쓸 때가 아니라 포트폴리오를 만들 때 한다.
-- 그래서 일기에 연결된 질문과 답변을 없앤다.
DROP TABLE diary_answers;
ALTER TABLE analyses DROP COLUMN questions, DROP COLUMN round;
