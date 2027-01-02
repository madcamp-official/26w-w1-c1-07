-- 개발용 시험 사용자. 여러 번 실행해도 한 명만 만든다.
INSERT INTO users (nickname)
SELECT '배부른나무꾼'
WHERE NOT EXISTS (SELECT 1 FROM users);
