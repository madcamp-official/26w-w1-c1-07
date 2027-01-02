import Link from "next/link";
import "@/app/extra.css";
import "./documents.css";

// 서류함은 전면 재개발 중이다. 새 화면이 준비되면 false로 바꾼다.
const REBUILDING: boolean = true;

export default function DocumentsLayout({ children }: LayoutProps<"/documents">) {
  if (!REBUILDING) return children;
  return (
    <main className="soon-page">
      <h1>아직 개발 중인 기능입니다.</h1>
      <p>서류함을 새로 만들고 있어요. 모은 활동은 그대로 보관되니 걱정하지 마세요.</p>
      <p>
        <Link className="button-link" href="/">
          내 방으로 가기
        </Link>
      </p>
    </main>
  );
}
