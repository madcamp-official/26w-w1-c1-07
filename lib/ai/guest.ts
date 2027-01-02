// 게스트를 가려내는 SQL과, 한도를 넘었을 때의 오류

// 가입은 했지만 로그인 수단이 없는 사람. user는 users 표의 이름이다.
export const isGuestSql = (user: string) =>
  `(${user}.agreed_at IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM user_logins login WHERE login.user_id = ${user}.id))`;

export class LimitError extends Error {}
