// 나무 속 서가의 글자. 그림은 archive.css가 깔고, 글자는 그림 위의 정해진 자리(1672×941)에 쓴다.
export function MonitorScreen() {
  return (
    <svg className="archive-screen" viewBox="0 0 1672 941" aria-hidden>
      <rect className="screen-light" x="272" y="420" width="396" height="252" rx="9" fill="#dfeac4" />
      <text x="300" y="476">활동 지원</text>
      <g fill="#b9c9a0">
        <rect x="300" y="508" width="340" height="38" rx="8" />
        <rect x="300" y="560" width="340" height="38" rx="8" />
        <rect x="300" y="612" width="220" height="38" rx="8" />
      </g>
    </svg>
  );
}

export function HolderLabel() {
  return (
    <svg viewBox="0 0 1672 941" aria-hidden>
      <text x="1150" y="706" textAnchor="middle">
        내 서류
      </text>
    </svg>
  );
}
