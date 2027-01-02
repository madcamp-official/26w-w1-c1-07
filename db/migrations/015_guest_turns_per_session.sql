-- 게스트의 AI 횟수를 하루가 아니라 한 사람당으로 센다. 게스트 전체의 한도는 두지 않는다.
DROP TABLE guest_ai_days;
ALTER TABLE users DROP COLUMN ai_day;
