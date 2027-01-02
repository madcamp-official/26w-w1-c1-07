import "server-only";
import { DOMParser, type Element, type Node } from "@xmldom/xmldom";
import { strFromU8 } from "fflate";
import { FileError } from "@/lib/files/open-file";

// 워드와 한글(HWPX)은 이름만 다르고 구조가 같다: 문단(p) 안에 글자 묶음(run), 그 안에 글자(t).
export const TAGS = {
  docx: { p: "w:p", run: "w:r", text: "w:t", table: "w:tbl", row: "w:tr", cell: "w:tc" },
  hwpx: { p: "hp:p", run: "hp:run", text: "hp:t", table: "hp:tbl", row: "hp:tr", cell: "hp:tc" },
} as const;
export type Editable = keyof typeof TAGS;

export type Place = { table: number; row: number; cell: number };
export type FileParagraph = { node: Element; text: string; place: Place | null };

export function parseXml(data: Uint8Array) {
  const text = strFromU8(data);
  // 문서 형식에는 필요 없는 선언이다. 외부 파일을 읽게 하는 공격에 쓰일 수 있어 막는다.
  if (/<!DOCTYPE|<!ENTITY/i.test(text)) throw new FileError("열 수 없는 파일입니다.");
  try {
    return new DOMParser({ onError: (level, message) => {
      if (level !== "warning") throw new Error(message);
    } }).parseFromString(text, "text/xml");
  } catch {
    throw new FileError("파일이 손상되어 읽을 수 없습니다.");
  }
}

export const isElement = (node: Node): node is Element => node.nodeType === 1;
export const childElements = (node: Node) => Array.from(node.childNodes).filter(isElement);

// 글자가 아니라 지운 내용이나 대체 그림 안의 글은 읽지 않는다.
const SKIPPED = new Set(["w:del", "w:moveFrom", "mc:Fallback", "w:instrText", "w:pict", "hp:secPr"]);

// 한글 파일은 줄바꿈과 탭이 글자(hp:t) 안에 들어 있다.
const textOf = (node: Element) =>
  Array.from(node.childNodes)
    .map((child) => {
      if (!isElement(child)) return child.nodeValue ?? "";
      if (child.tagName === "hp:lineBreak") return "\n";
      return child.tagName === "hp:tab" ? "\t" : (child.textContent ?? "");
    })
    .join("");

// 문단을 나오는 순서대로 모은다. 표 안의 문단에는 몇 번째 표의 어느 칸인지 적는다.
export function listParagraphs(root: Node, format: Editable): FileParagraph[] {
  const tags = TAGS[format];
  const found: FileParagraph[] = [];
  let tables = 0;

  function visit(node: Element, place: Place | null, owner: FileParagraph | null) {
    if (SKIPPED.has(node.tagName)) return;
    switch (node.tagName) {
      case tags.p:
        owner = { node, text: "", place };
        found.push(owner);
        break;
      case tags.text:
        if (owner) owner.text += textOf(node);
        return;
      case "w:tab":
        if (owner && (node.parentNode as Element | null)?.tagName === tags.run) owner.text += "\t";
        return;
      case "w:br":
      case "hp:lineBreak":
        if (owner) owner.text += "\n";
        return;
      case tags.table: {
        tables += 1;
        const table = tables;
        childElements(node)
          .filter((child) => child.tagName === tags.row)
          .forEach((row, r) =>
            childElements(row)
              .filter((child) => child.tagName === tags.cell)
              .forEach((cell, c) => {
                for (const child of childElements(cell)) {
                  visit(child, { table, row: r + 1, cell: c + 1 }, null);
                }
              }),
          );
        return;
      }
    }
    for (const child of childElements(node)) visit(child, place, owner);
  }
  for (const child of childElements(root)) visit(child, null, null);
  return found;
}

// 본문이 들어 있는 XML의 이름. 한글 파일은 구역마다 하나씩 있다.
export const isBodyPart = (format: Editable) => (name: string) =>
  format === "docx" ? name === "word/document.xml" : /^Contents\/section\d+\.xml$/.test(name);

export const sortParts = (names: string[]) =>
  [...names].sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
