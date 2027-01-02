-- 일기를 쓴 날짜. 일기를 지워도 나무의 길이가 그대로이도록 일기와 따로 남긴다.
-- 일기의 내용이나 번호는 남기지 않는다.
CREATE TABLE record_days (
  user_id  bigint NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  day      date NOT NULL,
  PRIMARY KEY (user_id, day)
);

-- 이미 쓴 일기의 날짜를 옮긴다. 오후 9시가 하루의 경계다.
INSERT INTO record_days (user_id, day)
SELECT DISTINCT user_id, (created_at AT TIME ZONE 'Asia/Seoul' + interval '3 hours')::date FROM diaries;
