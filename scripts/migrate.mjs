// db/migrations의 SQL 파일을 이름순으로 한 번씩만 실행한다.
// 실행한 파일 이름은 schema_migrations 표에 적어 둔다.
import { readdir, readFile } from "node:fs/promises";
import pg from "pg";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL이 없습니다. .env.local 파일을 확인하세요.");
  process.exit(1);
}

const folder = new URL("../db/migrations/", import.meta.url);
const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 5000,
});

try {
  await client.connect();
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name        text PRIMARY KEY,
      applied_at  timestamptz NOT NULL DEFAULT now()
    )
  `);
  const { rows } = await client.query("SELECT name FROM schema_migrations");
  const applied = new Set(rows.map((row) => row.name));
  const files = (await readdir(folder)).filter((f) => f.endsWith(".sql")).sort();

  let count = 0;
  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = await readFile(new URL(file, folder), "utf8");
    try {
      // 파일 하나를 트랜잭션으로 묶는다. 중간에 실패하면 전부 취소된다.
      await client.query("BEGIN");
      await client.query(sql);
      await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [file]);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw new Error(`${file} 실행 실패: ${error.message}`);
    }
    console.log(`적용: ${file}`);
    count += 1;
  }
  console.log(count === 0 ? "새로 적용할 파일이 없습니다." : `${count}개를 적용했습니다.`);

  if (process.argv.includes("--seed")) {
    await client.query(await readFile(new URL("../db/seed.sql", import.meta.url), "utf8"));
    console.log("시험용 사용자를 준비했습니다.");
  }
} catch (error) {
  console.error(error.message || error);
  process.exitCode = 1;
} finally {
  await client.end();
}
