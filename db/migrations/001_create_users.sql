-- 사용자 표. 로그인을 만들 때 휴대폰 번호와 비밀번호 칸을 추가한다.
CREATE TABLE users (
  -- 기본 키: 한 줄을 구별하는 번호. PostgreSQL이 1부터 차례로 붙인다.
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  -- 다른 사용자에게 보이는 익명 이름
  nickname    text NOT NULL,
  -- timestamptz: 시간대를 고려해 저장하는 시각
  created_at  timestamptz NOT NULL DEFAULT now()
);
