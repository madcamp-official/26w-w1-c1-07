import type { Metadata } from "next";
import { Suspense } from "react";
import { PaperNav } from "@/app/components/paper-nav";
import "./globals.css";
import "./extra.css";
import "./paper/base.css";
import "./paper/app.css";
import "./paper/volumes.css";
import "./paper/months.css";
import "./paper/scenes.css";
import "./paper/book.css";
import "./paper/fairy.css";
import "./paper/archive.css";

export const metadata: Metadata = {
  title: "초록 | choroc",
  description: "일기가 포트폴리오가 되는 기록 서비스",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <body className="collage">
        <Suspense fallback={null}><PaperNav /></Suspense>
        {children}
      </body>
    </html>
  );
}
