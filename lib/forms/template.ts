import "server-only";
import { XMLSerializer, type Document, type Element } from "@xmldom/xmldom";
import { strToU8, zipSync, type Zippable } from "fflate";
import { FileError, unzip } from "@/lib/files/open-file";
import {
  TAGS,
  childElements,
  isBodyPart,
  listParagraphs,
  parseXml,
  sortParts,
  type Editable,
  type FileParagraph,
} from "@/lib/files/paragraphs";

// 지원서 양식을 열어 문단마다 번호를 매긴다. 번호는 파일이 같으면 항상 같다.
type Template = {
  files: Record<string, Uint8Array>;
  parts: { name: string; document: Document }[];
  paragraphs: FileParagraph[];
};

function open(format: Editable, data: Uint8Array): Template {
  const files = unzip(data);
  const parts = sortParts(Object.keys(files).filter(isBodyPart(format))).map((name) => ({
    name,
    document: parseXml(files[name]),
  }));
  if (parts.length === 0) throw new FileError("양식의 본문을 찾지 못했습니다.");
  let tables = 0;
  const paragraphs = parts.flatMap(({ document }) => {
    const found = listParagraphs(document, format);
    // 구역이 여러 개이면 표의 번호를 이어서 매긴다.
    const numbered = found.map((item) => ({
      ...item,
      place: item.place && { ...item.place, table: item.place.table + tables },
    }));
    tables += Math.max(0, ...found.map(({ place }) => place?.table ?? 0));
    return numbered;
  });
  return { files, parts, paragraphs };
}

export const readTemplate = (format: Editable, data: Uint8Array) =>
  open(format, data).paragraphs.map(({ text, place }) => ({ text, place }));

// 밑줄이나 빈 괄호처럼 쓸 자리를 나타내는 글자만 있는지
export const isBlank = (text: string) => /^[\s_.·…()[\]{}:：/-]*$/.test(text);

// 고른 문단에 글을 넣는다. 양식에 있던 글은 지우지 않고, 나머지 파일은 그대로 둔다.
export function fillTemplate(
  format: Editable,
  data: Uint8Array,
  values: { slot: number; value: string }[],
): Uint8Array {
  const { files, parts, paragraphs } = open(format, data);
  for (const { slot, value } of values) {
    const paragraph = paragraphs[slot];
    if (paragraph && value.trim() !== "") write(paragraph, value.trim(), format);
  }
  for (const { name, document } of parts) {
    files[name] = strToU8(new XMLSerializer().serializeToString(document));
  }
  const output: Zippable = {};
  if (files.mimetype) output.mimetype = [files.mimetype, { level: 0 }]; // 맨 앞에, 압축하지 않고 넣는다.
  for (const [name, content] of Object.entries(files)) {
    if (name !== "mimetype") output[name] = content;
  }
  return zipSync(output);
}

function write({ node, text }: FileParagraph, value: string, format: Editable) {
  const tags = TAGS[format];
  const runs = childElements(node).filter(({ tagName }) => tagName === tags.run);
  const texts = runs.flatMap((run) => childElements(run).filter(({ tagName }) => tagName === tags.text));
  const blank = isBlank(text);
  // "지원자: ____ (서명)"처럼 글 사이에 밑줄이 있으면 그 자리에 넣는다.
  const line = blank ? undefined : texts.find((item) => /_{2,}/.test(item.textContent ?? ""));
  if (line && !value.includes("\n")) {
    line.textContent = (line.textContent ?? "").replace(/_{2,}/, () => value);
    clearLayout(node);
    return;
  }
  if (blank) {
    for (const old of texts) old.textContent = "";
  }
  // 글자 모양이 이어지도록 마지막 글자 묶음을 본떠 새로 만든다.
  const run = makeRun(node, runs[blank ? 0 : runs.length - 1], format);
  const lines = value.split("\n");
  // "성명:" 뒤에는 이어서 쓰고, 긴 글은 질문 아래의 새 줄에서 시작한다.
  const below = !blank && (lines.length > 1 || value.length > 60);
  lines.forEach((line, i) => {
    if (i > 0 || below) addBreak(run, format);
    addText(run, i === 0 && !blank && !below ? ` ${line}` : line, format);
  });
  const after = runs[runs.length - 1];
  node.insertBefore(run, after ? after.nextSibling : null);
  clearLayout(node);
}

// 한글이 저장해 둔 줄의 위치다. 글이 바뀌었으므로 지워서 다시 계산하게 한다.
function clearLayout(paragraph: Element) {
  for (const child of childElements(paragraph)) {
    if (child.tagName === "hp:linesegarray") paragraph.removeChild(child);
  }
}

function makeRun(paragraph: Element, like: Element | undefined, format: Editable) {
  const document = paragraph.ownerDocument as Document;
  const run = document.createElementNS(paragraph.namespaceURI, TAGS[format].run);
  if (format === "hwpx") {
    run.setAttribute("charPrIDRef", like?.getAttribute("charPrIDRef") ?? "0");
    return run;
  }
  const find = (parent: Element | undefined, name: string) =>
    parent && childElements(parent).find(({ tagName }) => tagName === name);
  // 빈 문단은 글자 묶음이 없어도 문단 설정에 글자 모양이 적혀 있다.
  const style = find(like, "w:rPr") ?? find(find(paragraph, "w:pPr"), "w:rPr");
  if (style) run.appendChild(style.cloneNode(true));
  return run;
}

function addText(run: Element, text: string, format: Editable) {
  const element = (run.ownerDocument as Document).createElementNS(run.namespaceURI, TAGS[format].text);
  if (format === "docx") element.setAttribute("xml:space", "preserve");
  element.textContent = text;
  run.appendChild(element);
}

function addBreak(run: Element, format: Editable) {
  const document = run.ownerDocument as Document;
  if (format === "docx") {
    run.appendChild(document.createElementNS(run.namespaceURI, "w:br"));
    return;
  }
  // 한글의 줄바꿈은 글자(hp:t) 안에 들어간다.
  const element = document.createElementNS(run.namespaceURI, "hp:t");
  element.appendChild(document.createElementNS(run.namespaceURI, "hp:lineBreak"));
  run.appendChild(element);
}
