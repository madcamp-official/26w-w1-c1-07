import "server-only";
import type { ExportFormat, FileContent } from "@/lib/export/blocks";
import { toDocx } from "@/lib/export/docx";
import { toHwpx } from "@/lib/export/hwpx";
import { toPdf } from "@/lib/export/pdf";
import { fileResponse } from "@/lib/files/open-file";

const MAKERS = { docx: toDocx, hwpx: toHwpx, pdf: toPdf };

export async function exportFile(content: FileContent, name: string, format: ExportFormat) {
  // 글의 내용을 바꾸지 않고, 파일 이름에 쓸 수 없는 글자만 뺀다.
  const safeName = name.replace(/[\\/:*?"<>|\p{Cc}]/gu, " ").trim().slice(0, 100);
  return fileResponse(await MAKERS[format](content), `${safeName}.${format}`, format);
}
