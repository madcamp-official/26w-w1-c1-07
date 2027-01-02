// 파일의 내용. 워드, 한글, PDF가 모두 이 모양을 받아 그리므로 세 파일의 내용이 항상 같다.
// check: 확인이 필요해 노랗게 칠할 글자
export type Run = { text: string; bold?: boolean; small?: boolean; check?: boolean };
export type Para = { runs: Run[]; bullet?: boolean; center?: boolean; spacious?: boolean };
export type Row = { left: Run; right: Para[] };
export type Block =
  | { kind: "title"; text: string }
  | { kind: "section"; text: string }
  | { kind: "heading"; runs: Run[] }
  | ({ kind: "para" } & Para)
  | { kind: "table"; rows: Row[] };
export type FileContent = { title: string; blocks: Block[] };

export const EXPORT_FORMATS = { docx: "워드", hwpx: "한글", pdf: "PDF" } as const;
export type ExportFormat = keyof typeof EXPORT_FORMATS;
export const isExportFormat = (value: unknown): value is ExportFormat =>
  typeof value === "string" && Object.hasOwn(EXPORT_FORMATS, value);

export const line = (text: string, options: Omit<Para, "runs"> & { check?: boolean } = {}): Block => {
  const { check, ...rest } = options;
  return { kind: "para", runs: [{ text, check }], ...rest };
};
