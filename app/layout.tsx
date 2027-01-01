import type { Metadata } from "next";
import { Gowun_Batang, Gowun_Dodum } from "next/font/google";
import { Header } from "./components/navigation";
import "./globals.css";
import "./nav.css";

const batang = Gowun_Batang({ weight: ["400", "700"], preload: false, variable: "--batang" });
const dodum = Gowun_Dodum({ weight: "400", preload: false, variable: "--dodum" });

export const metadata: Metadata = {
  title: "초록",
  description: "일기가 포트폴리오가 되는 기록 서비스",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${batang.variable} ${dodum.variable}`}>
      <body>
        <Header />
        {children}
      </body>
    </html>
  );
}
