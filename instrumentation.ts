// 서버를 켤 때 Next.js가 한 번 부른다.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { cleanUp } = await import("@/lib/cleanup");
  void cleanUp();
  setInterval(cleanUp, 60 * 60 * 1000).unref();
}
