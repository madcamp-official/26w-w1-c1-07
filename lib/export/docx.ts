import "server-only";
import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import type { Block, FileContent, Para, Row, Run } from "@/lib/export/blocks";

// Word는 글자 크기를 0.5pt, 길이를 1/20pt 단위로 센다.
const FONT = "맑은 고딕";
const MARGIN = 1134; // 2cm
const PAGE_WIDTH = 11906; // A4
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

export function toDocx({ title, blocks }: FileContent): Promise<Uint8Array> {
  const heading = (size: number, before: number, after: number) => ({
    run: { font: FONT, size, bold: true, color: "000000" },
    paragraph: { spacing: { before, after } },
  });
  return Packer.toBuffer(
    new Document({
      title,
      styles: {
        default: {
          document: { run: { font: FONT, size: 21 } },
          title: heading(36, 0, 120),
          heading1: heading(26, 320, 120),
          heading2: heading(22, 200, 80),
        },
      },
      sections: [
        {
          properties: {
            page: {
              size: { width: PAGE_WIDTH, height: 16838 },
              margin: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN },
            },
          },
          children: [{ kind: "title", text: title } as Block, ...blocks].map(toChild),
        },
      ],
    }),
  );
}

const toRun = ({ text, bold, small, check }: Run) =>
  new TextRun({
    text,
    bold: small ? false : bold,
    size: small ? 18 : undefined,
    highlight: check ? "yellow" : undefined,
  });

const toParagraph = ({ runs, bullet, center, spacious }: Para) =>
  new Paragraph({
    bullet: bullet ? { level: 0 } : undefined,
    alignment: center ? AlignmentType.CENTER : undefined,
    spacing: spacious ? { after: 160, line: 360 } : { after: 60, line: 300 },
    children: runs.map(toRun),
  });

function toChild(block: Block) {
  switch (block.kind) {
    case "title":
      return new Paragraph({
        text: block.text,
        heading: HeadingLevel.TITLE,
        alignment: AlignmentType.CENTER,
      });
    case "section":
      // 아래에 줄을 긋고, 다음 내용과 다른 쪽으로 떨어지지 않게 한다.
      return new Paragraph({
        text: block.text,
        heading: HeadingLevel.HEADING_1,
        keepNext: true,
        border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "808080", space: 2 } },
      });
    case "heading":
      return new Paragraph({
        heading: HeadingLevel.HEADING_2,
        keepNext: true,
        children: block.runs.map(toRun),
      });
    case "para":
      return toParagraph(block);
    case "table":
      return toTable(block.rows);
  }
}

// 왼쪽에 짧은 칸, 오른쪽에 긴 칸이 있는 표
function toTable(rows: Row[]) {
  const widths = [2400, CONTENT_WIDTH - 2400];
  const border = { style: BorderStyle.SINGLE, size: 4, color: "BFBFBF" };
  const none = { style: BorderStyle.NONE, size: 0, color: "auto" };
  const cell = (children: Paragraph[], width: number) =>
    new TableCell({
      children,
      width: { size: width, type: WidthType.DXA },
      margins: { top: 80, bottom: 80, left: 100, right: 100 },
    });
  return new Table({
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    columnWidths: widths,
    layout: TableLayoutType.FIXED, // 내용의 길이와 관계없이 칸의 너비를 지킨다.
    borders: {
      top: none,
      left: none,
      right: none,
      bottom: border,
      insideHorizontal: border,
      insideVertical: none,
    },
    rows: rows.map(
      ({ left, right }) =>
        new TableRow({
          cantSplit: true,
          children: [
            cell([toParagraph({ runs: [left] })], widths[0]),
            cell(right.map(toParagraph), widths[1]),
          ],
        }),
    ),
  });
}
