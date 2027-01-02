// 활동 하나의 자리. traits는 이 활동에 배정된 특성의 차례(0~5)다.
export type RadarLeaf = { id: string; title: string; traits: number[] };

const CENTER = { x: 160, y: 150 };
const RADIUS = 92;

// 꼭대기부터 시계 방향으로 여섯 방향
function pointAt(index: number, distance: number) {
  const angle = (Math.PI / 3) * index - Math.PI / 2;
  return {
    x: CENTER.x + Math.cos(angle) * distance,
    y: CENTER.y + Math.sin(angle) * distance,
  };
}
const toPoints = (distances: number[]) =>
  distances
    .map((distance, i) => pointAt(i, distance))
    .map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");

// 특성 중심에서 가장 가까운 빈 칸을 순서대로 골라 같은 특성도 따로 센다.
function pack(leaves: RadarLeaf[]) {
  const cells: {x:number; y:number}[]=[];
  const step=Math.min(8,130/Math.sqrt(Math.max(1,leaves.length)));
  const limit=Math.ceil(RADIUS/step);
  for(let row=-limit;row<=limit;row++) for(let col=-limit;col<=limit;col++){
    const x=(col+row%2*.5)*step, y=row*step*.866;
    if(Math.abs(x)<75 && Math.abs(y)+Math.abs(x)*.577<87) cells.push({x:CENTER.x+x,y:CENTER.y+y});
  }
  return leaves.map(({traits},i)=>{
    const points=traits.map(t=>pointAt(t,RADIUS*.72));
    const mid=(axis:"x"|"y")=>points.length ? points.reduce((v,p)=>v+p[axis],0)/points.length : CENTER[axis];
    const x=mid("x"),y=mid("y");
    const dist=(p:typeof CENTER)=>(p.x-x)**2+(p.y-y)**2;
    const index=cells.reduce((best,p,j)=> dist(p)<dist(cells[best]) ? j : best,0);
    return {...cells.splice(index,1)[0],turn:i*137.5,scale:step/8};
  });
}

type Props = { scores: { trait: string; points: number }[]; leaves?: RadarLeaf[] };

export function RadarChart({ scores, leaves = [] }: Props) {
  const packed=pack(leaves);
  const max = Math.max(1, ...scores.map(({ points }) => points));
  const distances = scores.map(({ points }) => (points / max) * RADIUS);
  return (
    <svg
      className="radar-chart"
      viewBox="0 0 320 300"
      role="img"
      aria-label={`특성 분포: ${scores.map(({ trait, points }) => `${trait} ${points}`).join(", ")}`}
    >
      {[1, 2 / 3, 1 / 3].map((ratio) => (
        <polygon key={ratio} points={toPoints(Array<number>(6).fill(RADIUS * ratio))} fill="#fff" fillOpacity="0.55" stroke="#958863" strokeDasharray="3 2" />
      ))}
      {scores.map((_, i) => {
        const { x, y } = pointAt(i, RADIUS);
        return <path key={i} d={`M${CENTER.x} ${CENTER.y}L${x.toFixed(1)} ${y.toFixed(1)}`} stroke="#958863" strokeDasharray="3 2" />;
      })}
      <polygon points={toPoints(distances)} fill="#7ba861" fillOpacity="0.45" stroke="#47703a" strokeWidth="2.5" />
      {leaves.map((leaf,i) => {
        const { x, y, turn, scale } = packed[i];
        return (
          <path
            key={leaf.id}
            className="radar-leaf"
            d="M0 -3.7Q4.6 .3 0 3.7Q-4.6 .3 0 -3.7Z"
            transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(0)}) scale(${scale})`}
          >
            <title>{leaf.title}</title>
          </path>
        );
      })}
      {scores.map(({ trait, points }, i) => {
        const { x, y } = pointAt(i, RADIUS + 24);
        return (
          <text key={trait} x={x.toFixed(1)} y={(y + 4).toFixed(1)} textAnchor="middle" fontSize="13" fontWeight="700" fill="#3b3a33">
            {trait} {points}
          </text>
        );
      })}
    </svg>
  );
}
