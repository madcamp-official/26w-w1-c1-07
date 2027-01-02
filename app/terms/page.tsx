import type { Metadata } from "next";
import { LegalPage } from "@/app/components/legal-page";
import { SERVICE_TERMS } from "@/lib/terms";

export const metadata: Metadata = { title: "이용약관 | 초록" };

export default function TermsPage() {
  return <LegalPage title="이용약관" sections={SERVICE_TERMS} />;
}
