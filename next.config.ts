import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // 예전 주소로 들어와도 새 화면이 열리게 한다.
  redirects: async () => [
    { source: "/write", destination: "/?write=1", permanent: false },
    { source: "/tree", destination: "/?tree=1", permanent: false },
    { source: "/basket", destination: "/?write=1", permanent: false },
    { source: "/diaries/:month(\\d{4}-\\d{2})", destination: "/diaries?month=:month", permanent: false },
  ],
  // PDF 도구는 자기 폴더의 파일을 읽으므로 묶지 않고 그대로 쓴다.
  serverExternalPackages: ["pdfkit"],
  // 배포할 때 PDF에 넣을 한글 글꼴도 함께 올린다.
  outputFileTracingIncludes: {
    "/api/**": [
      "./node_modules/@expo-google-fonts/nanum-gothic/400Regular/*.ttf",
      "./node_modules/@expo-google-fonts/nanum-gothic/700Bold/*.ttf",
    ],
  },
};

export default nextConfig;
