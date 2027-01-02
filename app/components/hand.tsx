// 양손. 오른손은 왼손 그림을 뒤집어 쓴다.
function Hands({ layer }: { layer: "behind" | "front" }) {
  return (
    <div className={`hands ${layer}`}>
      {["left", "right"].map((side) => (
        <div key={side} className={`side ${side}`}>
          <div className="hand" />
        </div>
      ))}
    </div>
  );
}

// 양손으로 든 서류첩. 손바닥은 서류첩 뒤에, 엄지는 앞에 두어 쥔 것처럼 보이게 한다.
// 내 방 그림과 같은 자리(1672×941)에 놓아 서류첩과 함께 움직인다.
export function CarriedFolder() {
  return (
    <div className="carried" aria-hidden>
      <Hands layer="behind" />
      <div className="folder-slot">
        <div className="folder-art" />
      </div>
      <Hands layer="front" />
    </div>
  );
}
