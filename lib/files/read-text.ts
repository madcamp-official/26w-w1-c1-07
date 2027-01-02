import "server-only";
import { inflateRawSync } from "node:zlib";
import CFB from "cfb";
import type { FileFormat } from "@/lib/files/formats";
import { FileError, unzip } from "@/lib/files/open-file";
import { isBodyPart, listParagraphs, parseXml, sortParts, type Editable } from "@/lib/files/paragraphs";

const MAX_TEXT = 60_000;

// 파일의 글자를 꺼낸다. PDF와 사진은 AI가 직접 보므로 null을 돌려준다.
export function readText(format: FileFormat, data: Uint8Array): string | null {
  const text =
    format === "docx" || format === "hwpx"
      ? readZipped(format, data)
      : format === "hwp"
        ? readHwp(data)
        : null;
  if (text === null) return null;
  if (text.trim() === "") {
    throw new FileError("읽을 수 있는 글자가 없습니다. 사진이나 PDF로 저장해 올려 주세요.");
  }
  return text.slice(0, MAX_TEXT);
}

function readZipped(format: Editable, data: Uint8Array) {
  const parts = unzip(data, isBodyPart(format));
  return sortParts(Object.keys(parts))
    .flatMap((name) => listParagraphs(parseXml(parts[name]), format))
    .map(({ text, place }) => (place ? `[표${place.table} ${place.row}행 ${place.cell}열] ${text}` : text))
    .join("\n");
}

// 한글(HWP 5)은 압축된 기록의 나열이다. 그 가운데 문단의 글자를 담은 기록(67번)만 읽는다.
const PARA_TEXT = 67;
function readHwp(data: Uint8Array) {
  let file: ReturnType<typeof CFB.read>;
  try {
    file = CFB.read(Buffer.from(data), { type: "buffer" });
  } catch {
    throw new FileError("파일이 손상되어 읽을 수 없습니다.");
  }
  const header = CFB.find(file, "/FileHeader")?.content;
  if (!header || !Buffer.from(header).toString("latin1", 0, 17).startsWith("HWP Document File")) {
    throw new FileError("한글이나 워드에서 docx 또는 hwpx로 다시 저장해 올려 주세요.");
  }
  const flags = Buffer.from(header).readUInt32LE(36);
  if (flags & 2) throw new FileError("암호가 걸린 파일은 읽을 수 없습니다.");

  const lines: string[] = [];
  for (let i = 0; ; i += 1) {
    const section = CFB.find(file, `/BodyText/Section${i}`)?.content;
    if (!section) break;
    try {
      const raw = Buffer.from(section);
      readRecords(flags & 1 ? inflateRawSync(raw, { maxOutputLength: 60 * 1024 * 1024 }) : raw, lines);
    } catch {
      throw new FileError("한글 파일을 읽지 못했습니다. hwpx로 다시 저장해 올려 주세요.");
    }
  }
  return lines.join("\n");
}

function readRecords(data: Buffer, lines: string[]) {
  for (let at = 0; at + 4 <= data.length; ) {
    const head = data.readUInt32LE(at);
    at += 4;
    let size = head >>> 20;
    if (size === 0xfff) {
      size = data.readUInt32LE(at);
      at += 4;
    }
    if ((head & 0x3ff) === PARA_TEXT) lines.push(decodeText(data.subarray(at, at + size)));
    at += size;
  }
}

function decodeText(data: Buffer) {
  let text = "";
  for (let at = 0; at + 2 <= data.length; at += 2) {
    const code = data.readUInt16LE(at);
    if (code >= 32) text += String.fromCharCode(code);
    else if (code === 10) text += "\n";
    else if (code !== 0 && code !== 13 && code < 24) {
      // 표나 그림의 자리를 나타내는 특수 글자는 8칸을 차지한다.
      if (code === 9) text += "\t";
      at += 14;
    }
  }
  return text;
}
