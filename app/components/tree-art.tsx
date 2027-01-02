import type { DecorationId, Trait } from "@/lib/tree-rules";

type Props = {
  length: number;
  stage: number;
  shape: Trait | null;
  decorations?: DecorationId[];
  wither?: number;
  label: string;
};
type Leaf = [x: number, y: number, rx: number, ry: number];

// 특성마다 다른 잎의 모양. 나무 꼭대기를 (0, 0)으로 본 자리다.
const CROWNS: Record<Trait | "기본", Leaf[]> = {
  기본: [[0, 0, 46, 40], [-30, 16, 30, 26], [30, 16, 30, 26]],
  "직무 적합성": [[0, -34, 16, 26], [0, -8, 30, 24], [0, 18, 44, 24]],
  "문제 해결": [[-46, -8, 26, 22], [46, -8, 26, 22], [0, -32, 28, 24], [-22, 18, 22, 18], [24, 20, 22, 18]],
  의사소통: [[0, 0, 74, 24], [-44, 12, 34, 20], [44, 12, 34, 20]],
  "협업·리더십": [[0, -42, 20, 34], [-18, -10, 18, 38], [18, -10, 18, 38], [0, 14, 30, 24]],
  자기주도성: [[0, -8, 44, 44]],
  "디지털·AI 활용": [[0, -34, 24, 11], [0, -12, 38, 12], [0, 12, 52, 13]],
};
const GREENS = ["#5f8f4a", "#7ba861", "#8fb974", "#6c9b55", "#9cc383"];

// 길이와 단계, 특성에 따라 나무를 그린다.
export function TreeArt({ length, stage, shape, wither=0, decorations = [], label }: Props) {
  const ground = 210;
  // 아주 길어져도 그림 밖으로 나가지 않게, 길수록 조금씩만 높인다.
  const height = stage < 2 ? 14 + length * 2 : 44 + 74 * (1 - Math.exp(-length / 60));
  const top = ground - height;
  const scale = stage < 2 ? 0 : Math.min(1.15, 0.5 + length / 90);
  const width = stage < 2 ? 3 : 6 + Math.min(12, length / 7);
  const crown = CROWNS[shape ?? "기본"];
  const has = (id: DecorationId) => decorations.includes(id);

  return (
    <svg className="tree" viewBox="0 0 200 230" role="img" aria-label={label}>
      <ellipse cx="100" cy={ground + 4} rx="70" ry="11" fill="#d5c6a1" />
      {stage === 0 && (
        <>
          <ellipse cx="100" cy={ground - 3} rx="9" ry="7" fill="#8a6137" />
          {length > 0 && (
            <path d={`M100 ${ground - 8}v-${6 + length}`} stroke="#7ba861" strokeWidth="3" strokeLinecap="round" />
          )}
        </>
      )}
      {stage === 1 && (
        <>
          <path d={`M100 ${ground}Q96 ${ground - height / 2} 100 ${top}`} stroke="#6c9b55" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d={`M100 ${top}q-26 -18 -32 6q20 12 32 -6`} fill="#7ba861" />
          <path d={`M100 ${top}q26 -18 32 6q-20 12 -32 -6`} fill="#8fb974" />
        </>
      )}
      {stage >= 2 && (
        <>
          <path
            d={`M${100 - width} ${ground}Q${100 - width / 2} ${ground - height / 2} ${100 - width / 3} ${top}L${100 + width / 3} ${top}Q${100 + width / 2} ${ground - height / 2} ${100 + width} ${ground}Z`}
            fill="#8a6137"
          />
          <g transform={`translate(100 ${top}) scale(${scale})`}>
            {crown.map(([x, y], i) => (
              <path key={i} d={`M0 20L${x} ${y}`} stroke="#8a6137" strokeWidth="5" strokeLinecap="round" />
            ))}
            {crown.map(([x, y, rx, ry], i) => (
              <g key={i} transform={`translate(${x} ${y}) scale(${rx*(1-wither*.28)} ${ry*(1-wither*.28)})`}>
                <path d="M-1 0L-.8 -.64L-.25 -1L.3 -.93L.89 -.51L1 .29L.48 .88L-.38 1L-.92 .55Z" fill={wither>1?"#957551":wither?"#818852":GREENS[i%GREENS.length]} />
                <path d="M-.8 -.64L-.25 -1L.3 -.93L.89 -.51L0 .1Z" fill="#ffefb53d"/>
              </g>
            ))}
            {/* 거목은 사과꽃이 핀 모습이다. */}
            {stage >= 4 && wither<2 &&
              crown.flatMap(([x, y, rx, ry], i) =>
                [-0.5, 0, 0.5].map((at) => (
                  <circle key={`${i}${at}`} cx={x + rx * at} cy={y - ry * (0.4 - Math.abs(at))} r="5" fill="#fff" stroke="#eeb4c0" strokeWidth="2" />
                )),
              )}
          </g>
        </>
      )}
      {has("ribbon") && (
        <path d={`M100 ${ground - 18}l-12 -7v14zl12 -7v14z`} fill="#c8553d" />
      )}
      {has("bird") && (
        <path d={`M${122} ${top + 6}q8 -12 18 -2l6 2l-6 3q-10 8 -18 -3`} fill="#3f7fa6" />
      )}
      {has("lamp") && (
        <>
          <path d={`M66 ${top + 20}v14`} stroke="#6b5a3a" strokeWidth="2" />
          <circle cx="66" cy={top + 40} r="7" fill="#f2b84b" />
        </>
      )}
      {has("nest") && (
        <>
          <path d={`M84 ${top + 2}h28q-3 13 -14 13t-14 -13`} fill="#7a5c2e" />
          <circle cx="94" cy={top + 1} r="4" fill="#fff" />
          <circle cx="102" cy={top + 1} r="4" fill="#fff" />
        </>
      )}
      {has("bench") && (
        <path d={`M138 ${ground - 12}h34M142 ${ground - 12}v14M168 ${ground - 12}v14M138 ${ground - 22}h34`} stroke="#7a5c2e" strokeWidth="4" strokeLinecap="round" />
      )}
    </svg>
  );
}
