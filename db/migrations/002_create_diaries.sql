-- 일기 표. 사용자 한 명이 일기를 여러 편 쓸 수 있다.
CREATE TABLE diaries (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  -- 외래 키: users 표에 있는 사용자만 넣을 수 있다.
  -- 사용자가 탈퇴하면(users에서 지우면) 그 사람의 일기도 함께 지운다.
  user_id     bigint NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  -- '\S'는 공백이 아닌 글자. 공백만 있는 일기를 막는다.
  content     text NOT NULL CHECK (content ~ '\S' AND char_length(content) <= 10000),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- 한 사용자의 일기를 최신순으로 빠르게 찾기 위한 색인.
-- 같은 시각에 쓴 일기도 순서가 흔들리지 않도록 id까지 넣는다.
CREATE INDEX diaries_user_latest_idx ON diaries (user_id, created_at DESC, id DESC);
