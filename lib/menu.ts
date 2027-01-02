// 메뉴에 보일 화면의 목록. 화면을 추가하면 여기에만 한 줄을 더한다.
export const MENU = [
  { href: "/?write=1", label: "일기" },
  { href: "/diaries", label: "책장" },
  { href: "/upload", label: "파일" },
  { href: "/activities", label: "활동" },
  { href: "/documents", label: "문서" },
  { href: "/?tree=1", label: "나무" },
  { href: "/forest", label: "둘러보기" },
  { href: "/plans", label: "계획" },
  { href: "/profile", label: "내 정보" },
] as const;
