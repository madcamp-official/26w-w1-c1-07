import Link from "next/link";
import type { ReactNode } from "react";
import "@/app/login/login.css";
import { TERMS_DATE, type Section } from "@/lib/terms";

// 이용약관과 개인정보 처리방침이 함께 쓰는 화면. 로그인하지 않아도 볼 수 있다.
export function LegalPage({ title, sections, children }: { title: string; sections: Section[]; children?: ReactNode }) {
  return (
    <main className="entrance legal">
      <h1>{title}</h1>
      <p className="hints">{TERMS_DATE}부터 적용합니다.</p>
      {sections.map(({ title, text, list, table }) => (
        <section key={title}>
          <h2>{title}</h2>
          {list ? (
            <ul>{text?.map((line) => <li key={line}>{line}</li>)}</ul>
          ) : (
            text?.map((line) => <p key={line}>{line}</p>)
          )}
          {table && (
            <div className="legal-table" tabIndex={0} role="region" aria-label={title}>
              <table>
                <thead>
                  <tr>{table.head.map((cell) => <th key={cell} scope="col">{cell}</th>)}</tr>
                </thead>
                <tbody>
                  {table.rows.map(([first, ...rest]) => (
                    <tr key={first}>
                      <th scope="row">{first}</th>
                      {rest.map((cell) => <td key={cell}>{cell}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ))}
      {children}
      <p>
        <Link href="/terms">이용약관</Link> · <Link href="/privacy">개인정보 처리방침</Link> · <Link href="/">초록으로 가기</Link>
      </p>
    </main>
  );
}
