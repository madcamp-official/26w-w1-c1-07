import "server-only";
import { strToU8, zipSync } from "fflate";
import type { Block, FileContent, Para, Row, Run } from "@/lib/export/blocks";

// 한글 파일(HWPX)은 XML 몇 개를 묶은 압축 파일이다. 정해 둔 틀에 내용만 채운다.
// 길이는 1/7200인치(HWPUNIT), 글자 크기는 1/100pt 단위다.
const PAGE = { width: 59528, height: 84188, margin: 5669 };
const CONTENT_WIDTH = PAGE.width - PAGE.margin * 2;
const LEFT_WIDTH = 12000;
const LANGS = ["hangul", "latin", "hanja", "japanese", "other", "symbol", "user"] as const;
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes" ?>';

const escape = (text: string) =>
  text
    // XML에 쓸 수 없는 제어 문자를 뺀다.
    .replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// 글자 모양. 순서가 번호가 된다.
const CHARS = {
  body: { size: 1050 },
  bold: { size: 1050, bold: true },
  check: { size: 1050, check: true },
  boldCheck: { size: 1050, bold: true, check: true },
  small: { size: 900 },
  smallCheck: { size: 900, check: true },
  title: { size: 1800, bold: true },
  section: { size: 1300, bold: true },
  heading: { size: 1100, bold: true },
  headingCheck: { size: 1100, bold: true, check: true },
} as const;
type CharName = keyof typeof CHARS;
const charId = (name: CharName) => Object.keys(CHARS).indexOf(name);

// 문단 모양. border는 아래에 그은 줄이다.
const PARAS = {
  body: { align: "LEFT", before: 0, after: 300, line: 150 },
  center: { align: "CENTER", before: 0, after: 300, line: 150 },
  spacious: { align: "JUSTIFY", before: 0, after: 800, line: 180 },
  bullet: { align: "LEFT", before: 0, after: 300, line: 150, left: 1200, indent: -900 },
  title: { align: "CENTER", before: 0, after: 600, line: 150 },
  section: { align: "LEFT", before: 1600, after: 600, line: 150, border: 2, keep: true },
  heading: { align: "LEFT", before: 1000, after: 400, line: 150, keep: true },
} as const;
type ParaName = keyof typeof PARAS;
const paraId = (name: ParaName) => Object.keys(PARAS).indexOf(name);

function header() {
  const all = (value: string | number) => LANGS.map((lang) => `${lang}="${value}"`).join(" ");
  const fonts = LANGS.map(
    (lang) =>
      `<hh:fontface lang="${lang.toUpperCase()}" fontCnt="1"><hh:font id="0" face="맑은 고딕" type="TTF" isEmbedded="0"><hh:typeInfo familyType="FCAT_GOTHIC" weight="6" proportion="4" contrast="0" strokeVariation="1" armStyle="1" letterform="1" midline="1" xHeight="1"/></hh:font></hh:fontface>`,
  ).join("");
  const border = (id: number, bottom: string) =>
    `<hh:borderFill id="${id}" threeD="0" shadow="0" centerLine="NONE" breakCellSeparateLine="0"><hh:slash type="NONE" Crooked="0" isCounter="0"/><hh:backSlash type="NONE" Crooked="0" isCounter="0"/>${["left", "right", "top"].map((side) => `<hh:${side}Border type="NONE" width="0.1 mm" color="#000000"/>`).join("")}${bottom}</hh:borderFill>`;
  const chars = Object.values(CHARS)
    .map((char: { size: number; bold?: boolean; check?: boolean }, id) =>
      [
        `<hh:charPr id="${id}" height="${char.size}" textColor="#000000" shadeColor="${char.check ? "#FFF2A8" : "none"}" useFontSpace="0" useKerning="0" symMark="NONE" borderFillIDRef="1">`,
        `<hh:fontRef ${all(0)}/><hh:ratio ${all(100)}/><hh:spacing ${all(0)}/><hh:relSz ${all(100)}/><hh:offset ${all(0)}/>`,
        char.bold ? "<hh:bold/>" : "",
        "</hh:charPr>",
      ].join(""),
    )
    .join("");
  const paras = Object.values(PARAS)
    .map(
      (para: { align: string; before: number; after: number; line: number; left?: number; indent?: number; border?: number; keep?: boolean }, id) =>
        `<hh:paraPr id="${id}" tabPrIDRef="0" condense="0" fontLineHeight="0" snapToGrid="0" suppressLineNumbers="0" checked="0" textDir="AUTO"><hh:align horizontal="${para.align}" vertical="BASELINE"/><hh:heading type="NONE" idRef="0" level="0"/><hh:breakSetting breakLatinWord="KEEP_WORD" breakNonLatinWord="KEEP_WORD" widowOrphan="0" keepWithNext="${para.keep ? 1 : 0}" keepLines="0" pageBreakBefore="0" lineWrap="BREAK"/><hh:autoSpacing eAsianEng="0" eAsianNum="0"/><hh:margin><hc:intent value="${para.indent ?? 0}" unit="HWPUNIT"/><hc:left value="${para.left ?? 0}" unit="HWPUNIT"/><hc:right value="0" unit="HWPUNIT"/><hc:prev value="${para.before}" unit="HWPUNIT"/><hc:next value="${para.after}" unit="HWPUNIT"/></hh:margin><hh:lineSpacing type="PERCENT" value="${para.line}" unit="HWPUNIT"/><hh:border borderFillIDRef="${para.border ?? 1}" offsetLeft="0" offsetRight="0" offsetTop="0" offsetBottom="0" connect="0" ignoreMargin="0"/></hh:paraPr>`,
    )
    .join("");
  const count = (items: object) => Object.keys(items).length;
  return `${XML}<hh:head xmlns:hh="http://www.hancom.co.kr/hwpml/2011/head" xmlns:hp="http://www.hancom.co.kr/hwpml/2011/paragraph" xmlns:hc="http://www.hancom.co.kr/hwpml/2011/core" version="1.4" secCnt="1"><hh:beginNum page="1" footnote="1" endnote="1" pic="1" tbl="1" equation="1"/><hh:refList><hh:fontfaces itemCnt="7">${fonts}</hh:fontfaces><hh:borderFills itemCnt="2">${border(1, '<hh:bottomBorder type="NONE" width="0.1 mm" color="#000000"/>')}${border(2, '<hh:bottomBorder type="SOLID" width="0.12 mm" color="#A0A0A0"/>')}</hh:borderFills><hh:charProperties itemCnt="${count(CHARS)}">${chars}</hh:charProperties><hh:tabProperties itemCnt="1"><hh:tabPr id="0" autoTabLeft="0" autoTabRight="0"/></hh:tabProperties><hh:paraProperties itemCnt="${count(PARAS)}">${paras}</hh:paraProperties><hh:styles itemCnt="1"><hh:style id="0" type="PARA" name="바탕글" engName="Normal" paraPrIDRef="0" charPrIDRef="0" nextStyleIDRef="0" langID="1042" lockForm="0"/></hh:styles></hh:refList><hh:compatibleDocument targetProgram="HWP2018"><hh:layoutCompatibility/></hh:compatibleDocument></hh:head>`;
}

// 첫 문단에는 쪽의 크기와 여백이 함께 들어간다.
const PAGE_SETTING = `<hp:secPr textDirection="HORIZONTAL" spaceColumns="1134" tabStop="8000" outlineShapeIDRef="0" memoShapeIDRef="0" textVerticalWidthHead="0" masterPageCnt="0"><hp:grid lineGrid="0" charGrid="0" wonggojiFormat="0"/><hp:startNum pageStartsOn="BOTH" page="0" pic="0" tbl="0" equation="0"/><hp:visibility hideFirstHeader="0" hideFirstFooter="0" hideFirstMasterPage="0" border="SHOW_ALL" fill="SHOW_ALL" hideFirstPageNum="0" hideFirstEmptyLine="0" showLineNumber="0"/><hp:pagePr landscape="WIDELY" width="${PAGE.width}" height="${PAGE.height}" gutterType="LEFT_ONLY"><hp:margin header="0" footer="0" gutter="0" left="${PAGE.margin}" right="${PAGE.margin}" top="${PAGE.margin}" bottom="${PAGE.margin}"/></hp:pagePr></hp:secPr><hp:ctrl><hp:colPr id="" type="NEWSPAPER" layout="LEFT" colCount="1" sameSz="1" sameGap="0"/></hp:ctrl>`;

const run = (text: string, char: CharName) =>
  `<hp:run charPrIDRef="${charId(char)}"><hp:t>${escape(text)}</hp:t></hp:run>`;
const paragraph = (content: string, para: ParaName) =>
  `<hp:p id="0" paraPrIDRef="${paraId(para)}" styleIDRef="0" pageBreak="0" columnBreak="0" merged="0">${content}</hp:p>`;

function runOf({ text, bold, small, check }: Run, heading = false) {
  if (small) return run(text, check ? "smallCheck" : "small");
  if (heading) return run(text, check ? "headingCheck" : "heading");
  if (bold) return run(text, check ? "boldCheck" : "bold");
  return run(text, check ? "check" : "body");
}

const paraOf = ({ runs, bullet, center, spacious }: Para) =>
  paragraph(
    (bullet ? run("•  ", "body") : "") + runs.map((item) => runOf(item)).join(""),
    bullet ? "bullet" : center ? "center" : spacious ? "spacious" : "body",
  );

function tableOf(rows: Row[], id: number) {
  const cell = (content: string, row: number, column: number) =>
    `<hp:tc name="" header="0" hasMargin="0" protect="0" editable="0" dirty="0" borderFillIDRef="2"><hp:subList id="" textDirection="HORIZONTAL" lineWrap="BREAK" vertAlign="TOP" linkListIDRef="0" linkListNextIDRef="0" textWidth="0" textHeight="0" hasTextRef="0" hasNumRef="0">${content}</hp:subList><hp:cellAddr colAddr="${column}" rowAddr="${row}"/><hp:cellSpan colSpan="1" rowSpan="1"/><hp:cellSz width="${column === 0 ? LEFT_WIDTH : CONTENT_WIDTH - LEFT_WIDTH}" height="1800"/><hp:cellMargin left="300" right="300" top="300" bottom="200"/></hp:tc>`;
  const table = `<hp:tbl id="${1000 + id}" zOrder="${id}" numberingType="TABLE" textWrap="TOP_AND_BOTTOM" textFlow="BOTH_SIDES" lock="0" dropcapstyle="None" pageBreak="CELL" repeatHeader="0" rowCnt="${rows.length}" colCnt="2" cellSpacing="0" borderFillIDRef="1" noAdjust="0"><hp:sz width="${CONTENT_WIDTH}" widthRelTo="ABSOLUTE" height="${rows.length * 1800}" heightRelTo="ABSOLUTE" protect="0"/><hp:pos treatAsChar="0" affectLSpacing="0" flowWithText="1" allowOverlap="0" holdAnchorAndSO="0" vertRelTo="PARA" horzRelTo="COLUMN" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/><hp:outMargin left="0" right="0" top="0" bottom="0"/><hp:inMargin left="300" right="300" top="300" bottom="200"/>${rows
    .map(
      ({ left, right }, i) =>
        `<hp:tr>${cell(paraOf({ runs: [left] }), i, 0)}${cell(right.map(paraOf).join(""), i, 1)}</hp:tr>`,
    )
    .join("")}</hp:tbl>`;
  return paragraph(`<hp:run charPrIDRef="0">${table}<hp:t/></hp:run>`, "body");
}

function blockOf(block: Block, index: number) {
  switch (block.kind) {
    case "title":
      return paragraph(`<hp:run charPrIDRef="0">${PAGE_SETTING}</hp:run>${run(block.text, "title")}`, "title");
    case "section":
      return paragraph(run(block.text, "section"), "section");
    case "heading":
      return paragraph(block.runs.map((item) => runOf(item, true)).join(""), "heading");
    case "para":
      return paraOf(block);
    case "table":
      return tableOf(block.rows, index);
  }
}

export function toHwpx({ title, blocks }: FileContent): Uint8Array {
  const body = [{ kind: "title", text: title } as Block, ...blocks].map(blockOf).join("");
  const files: Record<string, string> = {
    "version.xml": `${XML}<hv:HCFVersion xmlns:hv="http://www.hancom.co.kr/hwpml/2011/version" tagetApplication="WORDPROCESSOR" major="5" minor="1" micro="0" buildNumber="1" os="1" xmlVersion="1.4" application="choroc" appVersion="1.0"/>`,
    "META-INF/container.xml": `${XML}<ocf:container xmlns:ocf="urn:oasis:names:tc:opendocument:xmlns:container" xmlns:hpf="http://www.hancom.co.kr/schema/2011/hpf"><ocf:rootfiles><ocf:rootfile full-path="Contents/content.hpf" media-type="application/hwpml-package+xml"/></ocf:rootfiles></ocf:container>`,
    "Contents/content.hpf": `${XML}<opf:package xmlns:opf="http://www.idpf.org/2007/opf/" xmlns:hpf="http://www.hancom.co.kr/schema/2011/hpf" version="" unique-identifier="" id=""><opf:metadata><opf:title>${escape(title)}</opf:title><opf:language>ko</opf:language></opf:metadata><opf:manifest><opf:item id="header" href="Contents/header.xml" media-type="application/xml"/><opf:item id="section0" href="Contents/section0.xml" media-type="application/xml"/></opf:manifest><opf:spine><opf:itemref idref="header" linear="yes"/><opf:itemref idref="section0" linear="yes"/></opf:spine></opf:package>`,
    "Contents/header.xml": header(),
    "Contents/section0.xml": `${XML}<hs:sec xmlns:hs="http://www.hancom.co.kr/hwpml/2011/section" xmlns:hp="http://www.hancom.co.kr/hwpml/2011/paragraph" xmlns:hc="http://www.hancom.co.kr/hwpml/2011/core">${body}</hs:sec>`,
  };
  return zipSync({
    // 형식을 알리는 mimetype은 맨 앞에 압축하지 않고 넣어야 한다.
    mimetype: [strToU8("application/hwp+zip"), { level: 0 }],
    ...Object.fromEntries(Object.entries(files).map(([name, text]) => [name, strToU8(text)])),
  });
}
