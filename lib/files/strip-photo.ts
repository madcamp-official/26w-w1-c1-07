import type { FileFormat } from "@/lib/files/formats";

// 사진에 들어 있는 촬영 위치, 시각, 기기 정보를 지운다. 그림은 바꾸지 않는다.
// 저장하거나 AI에게 보내기 전에 부른다. 읽을 수 없는 사진이면 오류를 낸다.
export function stripPhoto(format: FileFormat, data: Buffer): Buffer {
  if (format === "jpg") return stripJpeg(data);
  if (format === "png") return stripPng(data);
  if (format === "webp") return stripWebp(data);
  return data;
}

const broken = () => new Error("손상된 사진입니다.");

function stripJpeg(data: Buffer) {
  const kept: Buffer[] = [];
  let orientation = 1;
  let at = 2;
  for (;;) {
    while (data[at] === 0xff && data[at + 1] === 0xff) at += 1; // 사이를 채운 값
    if (data[at] !== 0xff || at + 1 >= data.length) throw broken();
    const marker = data[at + 1];
    if (marker === 0xd9) break; // 사진의 끝. 뒤에 붙은 영상이나 다른 사진은 버린다.
    if (at + 4 > data.length) throw broken();
    let end = at + 2 + data.readUInt16BE(at + 2);
    if (end > data.length || end < at + 4) throw broken();
    const body = data.subarray(at + 4, end);
    if (marker === 0xe1) orientation = readOrientation(body) ?? orientation;
    if (marker === 0xda) {
      // 그림의 내용이 다음 표시까지 이어진다.
      while (end < data.length - 1 && !(data[end] === 0xff && !isPicture(data[end + 1]))) end += 1;
    }
    if (isNeeded(marker, body)) kept.push(data.subarray(at, end));
    at = end;
  }
  // 방향을 잃으면 사진이 누워 보이므로 방향만 다시 적는다.
  const direction = orientation === 1 ? [] : [writeOrientation(orientation)];
  return Buffer.concat([Buffer.from([0xff, 0xd8]), ...direction, ...kept, Buffer.from([0xff, 0xd9])]);
}

const isPicture = (byte: number) => byte === 0x00 || (byte >= 0xd0 && byte <= 0xd7);

// 부가 정보(APP1~APP15)와 메모 가운데 색을 정하는 것만 남긴다.
function isNeeded(marker: number, body: Buffer) {
  if (marker === 0xe2) return body.subarray(0, 11).toString("latin1") === "ICC_PROFILE";
  if (marker === 0xee) return true;
  return marker !== 0xfe && !(marker >= 0xe1 && marker <= 0xef);
}

function readOrientation(body: Buffer) {
  if (body.length < 18 || body.subarray(0, 6).toString("latin1") !== "Exif\0\0") return null;
  const tiff = body.subarray(6);
  const little = tiff[0] === 0x49;
  const u16 = (i: number) => (little ? tiff.readUInt16LE(i) : tiff.readUInt16BE(i));
  const start = little ? tiff.readUInt32LE(4) : tiff.readUInt32BE(4);
  if (start + 2 > tiff.length) return null;
  for (let i = 0, entry = start + 2; i < u16(start) && entry + 12 <= tiff.length; i += 1, entry += 12) {
    if (u16(entry) === 0x0112) {
      const value = u16(entry + 8);
      return value >= 1 && value <= 8 ? value : null;
    }
  }
  return null;
}

function writeOrientation(value: number) {
  const body = Buffer.from("457869660000" + "4d4d002a00000008" + "0001" + "0112000300000001" + "00000000" + "00000000", "hex");
  body.writeUInt16BE(value, 24);
  const head = Buffer.from([0xff, 0xe1, 0, 0]);
  head.writeUInt16BE(body.length + 2, 2);
  return Buffer.concat([head, body]);
}

function stripPng(data: Buffer) {
  const kept = [data.subarray(0, 8)];
  for (let at = 8; ; ) {
    if (at + 12 > data.length) throw broken();
    const end = at + 12 + data.readUInt32BE(at);
    if (end > data.length) throw broken();
    const type = data.subarray(at + 4, at + 8).toString("latin1");
    if (!["eXIf", "tEXt", "iTXt", "zTXt", "tIME"].includes(type)) kept.push(data.subarray(at, end));
    if (type === "IEND") return Buffer.concat(kept);
    at = end;
  }
}

function stripWebp(data: Buffer) {
  const kept: Buffer[] = [];
  const fileEnd = Math.min(data.length, 8 + data.readUInt32LE(4));
  for (let at = 12; at < fileEnd; ) {
    if (at + 8 > fileEnd) throw broken();
    const size = data.readUInt32LE(at + 4);
    if (at + 8 + size > fileEnd) throw broken();
    const end = at + 8 + size + (size % 2);
    const type = data.subarray(at, at + 4).toString("latin1");
    const chunk = Buffer.from(data.subarray(at, end));
    if (type === "VP8X") chunk[8] &= ~0x0c; // 부가 정보가 있다는 표시를 끈다.
    if (type !== "EXIF" && type !== "XMP ") kept.push(chunk);
    at = end;
  }
  const body = Buffer.concat(kept);
  const head = Buffer.from(data.subarray(0, 12));
  head.writeUInt32LE(body.length + 4, 4);
  return Buffer.concat([head, body]);
}
