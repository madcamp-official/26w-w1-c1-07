import "server-only";
import { strFromU8, unzipSync } from "fflate";
import { FORMATS, MAX_FILE_SIZE, type FileFormat } from "@/lib/files/formats";
import { stripPhoto } from "@/lib/files/strip-photo";

// 사용자에게 그대로 보여 줘도 되는 파일 오류
export class FileError extends Error {}

const MAX_UNZIPPED = 60 * 1024 * 1024;

// 압축을 푼다. 작은 파일이 풀면 엄청나게 커지는 경우를 막는다.
export function unzip(data: Uint8Array, wanted?: (name: string) => boolean) {
  let total = 0;
  try {
    return unzipSync(data, {
      filter: ({ name, originalSize }) => {
        if (wanted && !wanted(name)) return false;
        total += originalSize;
        if (total > MAX_UNZIPPED) throw new FileError("파일의 내용이 너무 큽니다.");
        return true;
      },
    });
  } catch (error) {
    if (error instanceof FileError) throw error;
    throw new FileError("파일이 손상되었거나 열 수 없는 형식입니다.");
  }
}

// 이름이 아니라 내용을 보고 종류를 정한다. 이름은 누구나 바꿀 수 있다.
export function detectFormat(data: Uint8Array): FileFormat | null {
  const starts = (...bytes: number[]) => bytes.every((byte, i) => data[i] === byte);
  if (starts(0x25, 0x50, 0x44, 0x46)) return "pdf";
  if (starts(0xff, 0xd8, 0xff)) return "jpg";
  if (starts(0x89, 0x50, 0x4e, 0x47)) return "png";
  if (starts(0x52, 0x49, 0x46, 0x46) && strFromU8(data.subarray(8, 12)) === "WEBP") return "webp";
  if (starts(0xd0, 0xcf, 0x11, 0xe0)) return "hwp"; // 옛 .doc도 여기에 걸리며, 읽을 때 걸러진다.
  if (starts(0x50, 0x4b)) {
    const names = new Set<string>();
    unzip(data, (name) => {
      names.add(name);
      return false;
    });
    if (names.has("word/document.xml")) return "docx";
    if (names.has("Contents/header.xml")) return "hwpx";
  }
  return null;
}

export type ReceivedFile = { name: string; format: FileFormat; data: Buffer };

// 요청에서 파일 하나를 꺼내고 검사한다.
export async function receiveFile(request: Request): Promise<{ file: ReceivedFile; form: FormData }> {
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!form || !(file instanceof File)) throw new FileError("파일을 골라 주세요.");
  if (file.size === 0) throw new FileError("빈 파일입니다.");
  if (file.size > MAX_FILE_SIZE) throw new FileError("파일은 8MB까지 올릴 수 있습니다.");
  const data = Buffer.from(await file.arrayBuffer());
  const format = detectFormat(data);
  if (!format) {
    throw new FileError("워드(docx), 한글(hwp, hwpx), PDF, 사진(jpg, png, webp) 파일만 올릴 수 있습니다.");
  }
  const name = file.name.replace(/[\p{Cc}/\\]/gu, "").slice(-150) || `파일.${format}`;
  try {
    return { file: { name, format, data: stripPhoto(format, data) }, form };
  } catch {
    throw new FileError("사진이 손상되어 읽을 수 없습니다. 다른 사진을 올려 주세요.");
  }
}

// 파일을 내려받게 하는 응답. 브라우저가 내용을 실행하지 않도록 항상 첨부 파일로 보낸다.
export function fileResponse(data: Uint8Array, name: string, format: FileFormat) {
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": FORMATS[format].type,
      "Content-Disposition": `attachment; filename="file.${format}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
