import "server-only";
import { join } from "node:path";
import PDFDocument from "pdfkit";
import type { Block, FileContent, Para, Row, Run } from "@/lib/export/blocks";

// 한글 글자가 들어 있는 나눔고딕(OFL)을 파일에 함께 넣는다. 받는 사람의 컴퓨터에 글꼴이 없어도 보인다.
const FONTS = join(process.cwd(), "node_modules/@expo-google-fonts/nanum-gothic");
const REGULAR = join(FONTS, "400Regular/NanumGothic_400Regular.ttf");
const BOLD = join(FONTS, "700Bold/NanumGothic_700Bold.ttf");

const MARGIN = 56; // 2cm
const LEFT_WIDTH = 120;
const INK = "#222222";

type Style = { size: number; gap: number; line: number; center?: boolean };
type Piece = Run & { width: number };

export function toPdf({ title, blocks }: FileContent): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const pdf = new PDFDocument({ size: "A4", margin: MARGIN, info: { Title: title }, font: REGULAR });
    const chunks: Buffer[] = [];
    pdf.on("data", (chunk: Buffer) => chunks.push(chunk));
    pdf.on("end", () => resolve(Buffer.concat(chunks)));
    pdf.on("error", reject);
    try {
      pdf.registerFont("regular", REGULAR);
      pdf.registerFont("bold", BOLD);
      draw(pdf, title, blocks);
      pdf.end();
    } catch (error) {
      reject(error);
    }
  });
}

function draw(pdf: PDFKit.PDFDocument, title: string, blocks: Block[]) {
  const width = pdf.page.width - MARGIN * 2;
  const bottom = pdf.page.height - MARGIN;
  let y = MARGIN;

  const setFont = ({ bold, small }: Run, size: number) =>
    pdf.font(bold && !small ? "bold" : "regular").fontSize(small ? 9 : size);
  const measure = (run: Run, text: string, size: number) => setFont(run, size).widthOfString(text);

  // 글을 너비에 맞춰 줄로 나눈다. 낱말 사이에서 나누고, 한 줄보다 긴 낱말만 글자 사이에서 나눈다.
  function toLines(runs: Run[], size: number, max: number): Piece[][] {
    const lines: Piece[][] = [[]];
    let used = 0;
    const put = (run: Run, text: string) => {
      const pieceWidth = measure(run, text, size);
      const line = lines[lines.length - 1];
      const last = line[line.length - 1];
      if (last && last.bold === run.bold && last.small === run.small && last.check === run.check) {
        last.text += text;
        last.width += pieceWidth;
      } else line.push({ ...run, text, width: pieceWidth });
      used += pieceWidth;
    };
    const breakLine = () => {
      lines.push([]);
      used = 0;
    };
    for (const run of runs) {
      for (const word of run.text.match(/\n|[^\S\n]+|\S+/g) ?? []) {
        if (word === "\n") breakLine();
        else if (word.trim() === "") {
          if (used > 0) put(run, word);
        } else if (used + measure(run, word, size) <= max) put(run, word);
        else {
          if (used > 0) breakLine();
          if (measure(run, word, size) <= max) put(run, word);
          else {
            for (const letter of word) {
              if (used + measure(run, letter, size) > max) breakLine();
              put(run, letter);
            }
          }
        }
      }
    }
    return lines;
  }

  function drawLine(line: Piece[], x: number, size: number) {
    for (const piece of line) {
      if (piece.check) {
        pdf.rect(x, y - 1, piece.width, size * 1.35).fill("#fff2a8");
      }
      setFont(piece, size)
        .fillColor(INK)
        .text(piece.text, x, y + (piece.small ? (size - 9) * 0.8 : 0), { lineBreak: false });
      x += piece.width;
    }
  }

  // keep: 다음 내용과 떨어지지 않도록 아래에 남겨 둘 높이
  function need(height: number, keep = 0) {
    if (y + height + keep <= bottom || y === MARGIN) return;
    pdf.addPage();
    y = MARGIN;
  }

  function text(runs: Run[], style: Style, x = MARGIN, max = width, keep = 0) {
    for (const line of toLines(runs, style.size, max)) {
      need(style.line, keep);
      const lineWidth = line.reduce((sum, piece) => sum + piece.width, 0);
      drawLine(line, style.center ? x + (max - lineWidth) / 2 : x, style.size);
      y += style.line;
    }
    y += style.gap;
  }

  const styleOf = ({ spacious, center }: Para): Style => ({
    size: 10.5,
    line: spacious ? 20 : 16.5,
    gap: spacious ? 10 : 3,
    center,
  });
  const indentOf = ({ bullet }: Para) => (bullet ? 12 : 0);

  function para(item: Para, x = MARGIN, max = width) {
    if (item.bullet) {
      need(styleOf(item).line);
      drawLine([{ text: "•", width: 12 }], x, 10.5);
    }
    text(item.runs, styleOf(item), x + indentOf(item), max - indentOf(item));
  }

  function tableRow({ left, right }: Row) {
    const rightWidth = width - LEFT_WIDTH;
    const heightOf = (item: Para, max: number) => {
      const { size, line, gap } = styleOf(item);
      return toLines(item.runs, size, max - indentOf(item)).length * line + gap;
    };
    const height = Math.max(
      heightOf({ runs: [left] }, LEFT_WIDTH - 10),
      right.reduce((sum, item) => sum + heightOf(item, rightWidth), 0),
    );
    // 한 쪽에 들어가는 줄은 나누지 않고 다음 쪽으로 넘긴다.
    need(Math.min(height + 10, bottom - MARGIN));
    y += 5;
    const top = y;
    const page = pdf.bufferedPageRange().count;
    para({ runs: [left] }, MARGIN, LEFT_WIDTH - 10);
    const leftEnd = y;
    y = top;
    for (const item of right) para(item, MARGIN + LEFT_WIDTH, rightWidth);
    // 오른쪽 칸이 다음 쪽으로 넘어갔으면 왼쪽 칸의 끝은 이미 지난 쪽에 있다.
    if (pdf.bufferedPageRange().count === page) y = Math.max(y, leftEnd);
    y += 2;
    pdf.moveTo(MARGIN, y).lineTo(MARGIN + width, y).lineWidth(0.5).stroke("#bfbfbf");
  }

  text([{ text: title, bold: true }], { size: 18, line: 26, gap: 6, center: true });
  for (const block of blocks) {
    if (block.kind === "section") {
      need(0, 70);
      if (y > MARGIN) y += 14;
      text([{ text: block.text, bold: true }], { size: 13, line: 19, gap: 2 });
      pdf.moveTo(MARGIN, y).lineTo(MARGIN + width, y).lineWidth(0.75).stroke("#808080");
      y += 7;
    } else if (block.kind === "heading") {
      need(0, 50);
      if (y > MARGIN) y += 6;
      text(block.runs.map((run) => ({ ...run, bold: true })), { size: 11, line: 17, gap: 3 });
    } else if (block.kind === "para") para(block);
    else if (block.kind === "table") block.rows.forEach(tableRow);
  }
}
