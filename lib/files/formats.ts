// 올릴 수 있는 파일의 종류. 브라우저와 서버가 함께 쓴다.
export const FORMATS = {
  docx: { label: "워드", type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
  hwpx: { label: "한글(HWPX)", type: "application/hwp+zip" },
  hwp: { label: "한글(HWP)", type: "application/x-hwp" },
  pdf: { label: "PDF", type: "application/pdf" },
  jpg: { label: "사진", type: "image/jpeg" },
  png: { label: "사진", type: "image/png" },
  webp: { label: "사진", type: "image/webp" },
} as const;
export type FileFormat = keyof typeof FORMATS;

export const ACCEPT = ".docx,.hwpx,.hwp,.pdf,.jpg,.jpeg,.png,.webp";
export const MAX_FILE_SIZE = 8 * 1024 * 1024;
export const isImage = (format: FileFormat) =>
  format === "jpg" || format === "png" || format === "webp";
