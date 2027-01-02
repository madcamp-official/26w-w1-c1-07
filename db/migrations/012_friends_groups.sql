-- 친구 코드와 그룹 코드. 헷갈리기 쉬운 글자(0, O, 1, I, L)는 쓰지 않는다.
CREATE FUNCTION new_code() RETURNS text LANGUAGE sql VOLATILE AS $$
  SELECT string_agg(
           substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + get_byte(random.bytes, i) % 31, 1), '')
    FROM (SELECT uuid_send(gen_random_uuid()) AS bytes) AS random,
         unnest(ARRAY[0, 1, 2, 3, 4, 5, 9, 10]) AS i
$$;

ALTER TABLE users
  ADD COLUMN friend_code   text NOT NULL UNIQUE DEFAULT new_code(),
  ADD COLUMN shape_private boolean NOT NULL DEFAULT false,
  ADD COLUMN tree_count    integer NOT NULL DEFAULT 12 CHECK (tree_count BETWEEN 1 AND 30),
  ADD COLUMN decorations   text[] NOT NULL DEFAULT '{}';

-- user_id의 둘러보기에 friend_id의 나무가 보인다. 반대 방향은 따로 추가해야 한다.
CREATE TABLE friends (
  user_id     bigint NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  friend_id   bigint NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, friend_id),
  CHECK (user_id <> friend_id)
);

-- 나무에 붙인 별칭. 붙인 사람에게만 보인다.
CREATE TABLE tree_aliases (
  user_id    bigint NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  target_id  bigint NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  alias      text NOT NULL CHECK (alias ~ '\S'),
  PRIMARY KEY (user_id, target_id)
);

-- 그룹의 주인은 가장 먼저 들어온 사람이다. 주인이 나가면 다음 사람이 저절로 주인이 된다.
CREATE TABLE groups (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code        text NOT NULL UNIQUE DEFAULT new_code(),
  name        text NOT NULL CHECK (name ~ '\S'),
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE group_members (
  group_id   bigint NOT NULL REFERENCES groups (id) ON DELETE CASCADE,
  user_id    bigint NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  joined_at  timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (group_id, user_id)
);
CREATE INDEX group_members_user_idx ON group_members (user_id);

-- 마지막 사람이 나가거나 탈퇴하면 그룹을 지운다.
CREATE FUNCTION delete_empty_group() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  DELETE FROM groups WHERE id = OLD.group_id
    AND NOT EXISTS (SELECT 1 FROM group_members WHERE group_id = OLD.group_id);
  RETURN NULL;
END $$;
CREATE TRIGGER group_members_empty AFTER DELETE ON group_members
  FOR EACH ROW EXECUTE FUNCTION delete_empty_group();

CREATE TABLE group_goals (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  group_id     bigint NOT NULL REFERENCES groups (id) ON DELETE CASCADE,
  title        text NOT NULL CHECK (title ~ '\S'),
  target_date  date,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX group_goals_group_idx ON group_goals (group_id);

-- 응원. 종류마다 하루에 한 번씩 보낼 수 있고, 나무의 길이에는 영향을 주지 않는다.
CREATE TABLE cheers (
  from_id     bigint NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  to_id       bigint NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  kind        text NOT NULL CHECK (kind IN ('water', 'fertilizer')),
  day         date NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (to_id, day, from_id, kind)
);
