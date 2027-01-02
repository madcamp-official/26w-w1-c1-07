// 서버에서만 쓰는 파일. 브라우저 코드에서 불러오면 빌드 오류가 난다.
import "server-only";
import { Pool, type PoolClient } from "pg";

// Pool은 DB 연결을 몇 개 만들어 두고 돌려쓰는 묶음이다.
// 쿼리마다 새로 연결하면 느리고, PostgreSQL이 받을 수 있는 연결 수도 금방 찬다.
function createPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL이 없습니다. .env.local 파일을 확인하세요.");
  }

  const pool = new Pool({
    connectionString,
    max: 10,
    connectionTimeoutMillis: 5000,
  });
  // 쉬고 있던 연결이 끊겨도 서버 전체가 멈추지 않게 한다.
  pool.on("error", (error) => console.error("DB 연결 오류:", error.message));
  return pool;
}

// 개발 중에는 파일을 저장할 때마다 이 코드가 다시 실행된다.
// 그때마다 Pool이 새로 생기지 않도록 전역 변수에 넣어 두고 다시 쓴다.
const globalForDb = globalThis as unknown as { pool?: Pool };

export function getPool() {
  globalForDb.pool ??= createPool();
  return globalForDb.pool;
}

// 여러 SQL을 하나로 묶는다. 모두 성공하면 COMMIT, 하나라도 실패하면 ROLLBACK으로 전부 취소한다.
export async function withTransaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  // 트랜잭션은 연결 하나에서 이루어지므로, Pool에서 연결을 하나 빌려 끝까지 쓴다.
  const client = await getPool().connect();
  let broken: Error | undefined;
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch((rollbackError: Error) => {
      broken = rollbackError;
    });
    throw error;
  } finally {
    client.release(broken); // 연결이 망가졌으면 버리고, 아니면 돌려준다.
  }
}
