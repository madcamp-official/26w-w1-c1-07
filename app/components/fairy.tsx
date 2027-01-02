import Image from "next/image";
import branch from "@/app/paper/fairy-branch.webp";
import fairyBody from "@/app/paper/fairy-body.webp";
import dandelion from "@/app/paper/fairy-dandelion.webp";
import glasses from "@/app/paper/fairy-glasses.webp";
import hat from "@/app/paper/fairy-hat.webp";
import leaf from "@/app/paper/fairy-leaf.webp";
import magnifier from "@/app/paper/fairy-magnifier.webp";
import read from "@/app/paper/fairy-read.webp";
import stump from "@/app/paper/fairy-stump.webp";
import telescope from "@/app/paper/fairy-telescope.webp";
import walk from "@/app/paper/fairy-walk.webp";
import write from "@/app/paper/fairy-write.webp";
import fairy from "@/app/paper/fairy.webp";

// 포즈 그림은 모두 같은 크기이고, 처음 그림과 풀밭의 자리가 같다.
const POSES = { branch, dandelion, glasses, hat, leaf, magnifier, read, stump, telescope, walk, write };
export type FairyPose = keyof typeof POSES;

// flying이면 날아와 내려앉고, 그 자리에서 풀밭이 자라난다(app/paper/fairy.css).
// pose가 없으면 처음 인사하는 모습이다. next는 깜빡이지 않게 미리 받아 둘 다음 포즈이다.
type Props = { className: string; flying?: boolean; sizes: string; pose?: FairyPose; next?: FairyPose };

// 숲의 요정 초롱
export function Fairy({ className, flying, sizes, pose, next }: Props) {
  return (
    <div className={`fairy ${className}`} data-flying={flying || undefined} data-pose={pose} aria-hidden>
      {pose ? (
        <Image key={pose} className="fairy-pose" src={POSES[pose]} alt="" loading="eager" unoptimized />
      ) : (
        <Image className="fairy-whole" src={fairy} alt="" loading="eager" sizes={sizes} />
      )}
      {flying && <Image className="fairy-body" src={fairyBody} alt="" loading="eager" sizes={sizes} />}
      {next && <Image className="fairy-next" src={POSES[next]} alt="" loading="eager" unoptimized />}
    </div>
  );
}
