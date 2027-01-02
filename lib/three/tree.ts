import * as THREE from "three";
import type { Mood } from "@/lib/mood";
import { SHAPES, heightOf, type DecorationId, type Trait } from "@/lib/tree-rules";

// 나무 하나를 3D로 만든다. 종이 조각을 합쳐 장면마다 같은 실루엣을 쓴다.
export type TreeLook = {
  id: string;
  length: number;
  stage: number;
  shape: Trait | null;
  // 0 싱싱함, 1 조금 시듦, 2 많이 시듦, 3 잎이 거의 떨어짐
  wither: number;
  decorations?: DecorationId[];
};
export type TreeModel = {
  group: THREE.Group;
  height: number;
  sway: (time: number) => void;
  glow: (on: boolean) => void;
};

export const POT_HEIGHT = 0.95;

type Blob = [x: number, y: number, rx: number, ry: number];
// 특성마다 다른 잎 뭉치의 자리. 줄기 꼭대기가 (0, 0)이다.
const CROWNS: Record<Trait | "기본", Blob[]> = {
  기본: [[0, 0.1, 1, 0.8], [0.7, -0.25, 0.65, 0.5]],
  "직무 적합성": [[0, 0.95, 0.38, 0.6], [0, 0.3, 0.68, 0.55], [0, -0.35, 0.98, 0.5]],
  "문제 해결": [[0, .98, .53, .43], [1.32, .4, .5, .4], [.73, -.25, .42, .34]],
  의사소통: [[0, 0.05, 1.05, 0.48], [1.1, -0.2, 0.75, 0.38]],
  "협업·리더십": [[0, 1, 0.45, 0.8], [0.42, 0.3, 0.42, 0.85], [0, -0.25, 0.68, 0.5]],
  자기주도성: [[0, 0.3, 1.02, 1]],
  "디지털·AI 활용": [[0, 1.12, .56, .17], [0, .38, .91, .18], [0, -.38, 1.23, .21]],
};
const GREENS = ["#4f7f3d", "#6a9a4c", "#84ad5b", "#9dc06c", "#b2cd7c"];
const DULL = ["#6d7248", "#857c4c", "#8d7a4f", "#96805a"];
const WITHER = [
  { mix: 0, keep: 1 },
  { mix: 0.5, keep: 0.85 },
  { mix: 0.85, keep: 0.5 },
  { mix: 1, keep: 0.12 },
];

const UP = new THREE.Vector3(0, 1, 0);

// 같은 나무는 언제나 같은 모양이 되도록 번호로 난수를 만든다.
export function randomOf(text: string) {
  let seed = 7;
  for (const letter of text) seed = (seed * 31 + letter.charCodeAt(0)) >>> 0;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function leafShape() {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([
    0,0,0, -.36,.39,.14, -.24,.7,.11, 0,1,0, .26,.7,.1, .36,.39,.14, 0,.48,-.04
  ], 3));
  g.setAttribute("uv",new THREE.Float32BufferAttribute([.5,0,0,.39,.2,.7,.5,1,.8,.7,1,.39,.5,.48],2));
  g.setIndex([0,6,1,1,6,2,2,6,3,3,6,4,4,6,5,5,6,0]);
  g.computeVertexNormals();
  return g;
}

function blossom() {
  const vertices: number[] = [];
  for (let i=0; i<10; i++) {
    const a=i*Math.PI/5, b=(i+1)*Math.PI/5;
    const r=i%2 ? .55 : 1, t=1.55-r;
    vertices.push(0,0,-.24,r*Math.cos(a),r*Math.sin(a),0,t*Math.cos(b),t*Math.sin(b),0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  g.computeVertexNormals();
  return g;
}

// 줄기, 뿌리, 수관의 고정된 조각은 한 번에 그린다.
function bindPaper(group: THREE.Group) {
  const xyz:number[]=[], rgb:number[]=[], uv:number[]=[], indices:number[]=[];
  const point=new THREE.Vector3();
  for (const mesh of [...group.children]) {
    if (!(mesh instanceof THREE.Mesh) || mesh instanceof THREE.InstancedMesh) continue;
    mesh.updateMatrix();
    const g=mesh.geometry, pos=g.attributes.position, offset=xyz.length/3;
    const {r,g:green,b}=mesh.material.color;
    for(let i=0;i<pos.count;i++){
      point.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrix);
      xyz.push(point.x,point.y,point.z);
      uv.push(point.x+point.z*.61,point.y+point.z*.4);
      rgb.push(r,green,b);
    }
    for(let i=0;i<(g.index?.count ?? pos.count);i++) indices.push(offset+(g.index?.getX(i) ?? i));
    group.remove(mesh);
  }
  if (!xyz.length) return;
  const g=new THREE.BufferGeometry();
  g.setAttribute("position",new THREE.Float32BufferAttribute(xyz,3));
  g.setAttribute("color",new THREE.Float32BufferAttribute(rgb,3));
  g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  g.computeVertexNormals();
  const material=paper("#ffffff");
  material.vertexColors=true;
  material.map=fiber();
  group.add(new THREE.Mesh(g,material));
}

let grain: THREE.DataTexture | undefined;
function fiber(){
  if (grain) return grain;
  const data=new Uint8Array(128*128*4), random=randomOf("choroc");
  for(let i=0;i<data.length;i+=4){
    data.fill(191+random()*64,i,i+3);
    data[i+3]=255;
  }
  grain=new THREE.DataTexture(data,128,128);
  grain.wrapS=grain.wrapT=THREE.RepeatWrapping;
  grain.minFilter=THREE.LinearMipMapLinearFilter;
  grain.generateMipmaps=true;
  grain.needsUpdate=true;
  return grain;
}

const paper = (color: string) =>
  new THREE.MeshLambertMaterial({ color, flatShading: true, side: THREE.DoubleSide });

function stick(from: THREE.Vector3, to: THREE.Vector3, bottom: number, top: number, material: THREE.Material) {
  const path = to.clone().sub(from);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, path.length(), 7), material);
  mesh.position.copy(from).addScaledVector(path, 0.5);
  mesh.quaternion.setFromUnitVectors(UP, path.normalize());
  return mesh;
}

export function makePot() {
  const pot = new THREE.Group();
  const clay = paper("#b9633f");
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.55, 0.75, 20), clay);
  body.position.y = 0.375;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.765, 0.7, 0.2, 20, 1, true), paper("#e6c59c"));
  band.position.y = 0.5;
  band.scale.setScalar(1.012);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.85, 0.2, 20), paper("#c8734c"));
  rim.position.y = POT_HEIGHT - 0.1;
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.04, 20), paper("#5d4029"));
  soil.position.y = POT_HEIGHT;
  pot.add(body, band, rim, soil);
  for(let i=0;i<18;i++){
    const a=i*Math.PI/9;
    const tile=new THREE.Mesh(new THREE.OctahedronGeometry(.076),paper(i%2?"#ac5733":"#896237"));
    tile.position.set(.744*Math.cos(a),.5,.744*Math.sin(a));
    tile.rotation.y=-a;
    tile.scale.x=.24;
    pot.add(tile);
    const moss=new THREE.Mesh(new THREE.IcosahedronGeometry(.084,0),paper(i%2?"#819046":"#9faa63"));
    moss.position.set(.65*Math.cos(a),.97,.65*Math.sin(a));
    moss.scale.y=.64;
    pot.add(moss);
  }
  bindPaper(pot);
  return pot;
}

export function makeTree(look: TreeLook, mood: Mood, pot = false): TreeModel {
  return buildTree(look,mood,pot,false);
}

// 먼 그룹은 같은 모형에서 잔가지와 잎 수만 줄인다.
export function distantTree(look:TreeLook, mood:Mood) {
  return buildTree(look,mood,false,true);
}

function buildTree(look:TreeLook, mood:Mood, pot:boolean, distant:boolean): TreeModel {
  const { length, stage, shape, decorations = [] } = look;
  const random = randomOf(look.id);
  const wither = WITHER[look.wither] ?? WITHER[0];
  const group = new THREE.Group();
  const plant = new THREE.Group();
  const base = pot ? POT_HEIGHT : 0;
  plant.position.y = base;
  group.add(plant);
  if (pot) group.add(makePot());

  const bark = paper("#7a5232");
  const white = paper("#ffffff");
  white.map=fiber(); // 색은 잎마다 정한다.
  const leaves: THREE.Matrix4[] = [];
  const colors: THREE.Color[] = [];
  const place = new THREE.Object3D();
  function addLeaf(at: THREE.Vector3, out: THREE.Vector3, size: number, tone: number, seasonal = true) {
    place.position.copy(at);
    place.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), out.clone().normalize());
    place.rotateZ(random() * Math.PI * 2);
    place.rotateX(seasonal ? .24 : .06);
    if (seasonal && wither.mix) {
      const down = new THREE.Quaternion().setFromUnitVectors(UP,new THREE.Vector3(out.x,-1,out.z).normalize());
      place.quaternion.slerp(down,wither.mix*.87);
    }
    place.scale.setScalar(size);
    place.updateMatrix();
    leaves.push(place.matrix.clone());
    const color = new THREE.Color(GREENS[Math.min(GREENS.length - 1, Math.floor(tone * GREENS.length))]);
    color.lerp(new THREE.Color(DULL[Math.floor(random() * DULL.length)]), wither.mix);
    if (seasonal && look.wither < 2) {
      if (mood.season === 0 && random() < 0.04) color.set("#ffcfbf");
      if (mood.season === 1) color.lerp(new THREE.Color("#245f4b"),.32);
      if (mood.season === 2 && random() < 0.2) color.set("#dba23f");
      if (mood.season === 3 && out.y > 0.55) color.lerp(new THREE.Color("#ffffff"), 0.63 + random() * 0.35);
    }
    colors.push(color);
  }

  const height = heightOf(length);

  if (stage === 0) {
    const mound = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), paper("#6d4a2d"));
    mound.scale.y = 0.45;
    const seed = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), paper("#a9743f"));
    seed.scale.set(1, 1.35, 1);
    seed.position.y = 0.24;
    plant.add(mound, seed);
    if (length > 0) {
      const tip = new THREE.Vector3(0.03, 0.34 + length * 0.05, 0);
      plant.add(stick(new THREE.Vector3(0, 0.28, 0), tip, 0.03, 0.02, paper("#8fb35a")));
      addLeaf(tip, new THREE.Vector3(0.4, 1, 0.3), 0.2, 0.8, false);
    }

  } else if (stage === 1) {
    const stem = paper(`#${new THREE.Color("#7fa44c").lerp(new THREE.Color("#8d7a4f"), wither.mix).getHexString()}`);
    const tip = new THREE.Vector3(0.06, height, 0);
    const middle = new THREE.Vector3(-0.05, height * 0.55, 0);
    plant.add(stick(new THREE.Vector3(), middle, 0.06, 0.05, stem), stick(middle, tip, 0.05, 0.035, stem));
    const pairs = 1 + Math.floor((length - 5) / 5);
    for (let pair = 0; pair < pairs; pair += 1) {
      const y = height * (1 - pair * 0.24);
      for (const side of [0, 1]) {
        const angle = pair * 1.5 + side * Math.PI + 0.25;
        const out = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
        const leaf = new THREE.Object3D();
        // 떡잎은 줄기에서 옆으로 눕힌다. 시들면 아래로 처진다.
        leaf.position.set(0, y, 0);
        leaf.quaternion.setFromUnitVectors(UP, out.clone().setY(0.45 - wither.mix * 1.1).normalize());
        leaf.scale.setScalar(0.5 - pair * 0.07 + length * 0.008);
        leaf.updateMatrix();
        leaves.push(leaf.matrix.clone());
        colors.push(new THREE.Color(GREENS[2 + side]).lerp(new THREE.Color(DULL[side]), wither.mix));
      }
    }

  } else {
    const size = 0.42 + Math.min(1.1, height * 0.27);
    const crownBase = Math.max(0.35, height - size * 0.75);
    const thick = (.05 + height * .05) * (stage===4 ? 1.55 : stage===2 ? .72 : 1);
    const bends = [0, 1, 2, 3].map(
      (i) => new THREE.Vector3((random() - 0.5) * thick * (i && 1.3), (crownBase * i) / 3, (random() - 0.5) * thick * (i && 1.2)),
    );
    for (let i = 0; i < 3; i += 1) {
      plant.add(stick(bends[i], bends[i + 1], thick * (1.35 - i * 0.28), thick * (1.07 - i * 0.28), bark));
      const knot = new THREE.Mesh(new THREE.IcosahedronGeometry(thick * (1.05 - i * 0.28), 1), bark);
      knot.position.copy(bends[i + 1]);
      plant.add(knot);
    }
    for (let i = 0; i < 5; i += 1) {
      const angle = (i / 5) * Math.PI * 2;
      const root = new THREE.Vector3(Math.cos(angle) * thick * 2.4, 0, Math.sin(angle) * thick * 2.4);
      plant.add(stick(root, new THREE.Vector3(0, thick * 2, 0), thick * 0.4, thick * 0.7, bark));
    }
    const fork = bends[3];
    const inner = paper(look.wither > 1 ? "#6f6742" : look.wither ? "#5d6b3d" : "#4f7f3b");
    const blobs = CROWNS[shape ?? "기본"].flatMap(([x, y, rx, ry]) =>
      // 옆으로 난 뭉치는 네 방향으로 펼친다.
      x === 0
        ? [{ at: new THREE.Vector3(0, y, 0), rx, ry }]
        : [0, 1, 2, 3].map((turn) => {
            const angle = (turn * Math.PI) / 2 + 0.5;
            return { at: new THREE.Vector3(Math.cos(angle) * x, y + (turn % 2) * 0.1, Math.sin(angle) * x), rx, ry };
          }),
    );
    for (const { at, rx, ry } of blobs) {
      const center = at.clone().multiplyScalar(size).add(new THREE.Vector3(fork.x, crownBase + size * 0.55, fork.z));
      center.y -= wither.mix * size * Math.abs(at.x)*.32;
      plant.add(stick(fork.clone().multiplyScalar(0.86), center, thick * 0.5, thick * 0.16, bark));
      for(let j=0;j<(distant ? 2 : 5);j++){
        const angle=j*2.4;
        const tip=center.clone().add(new THREE.Vector3(Math.cos(angle)*rx,.54*ry,Math.sin(angle)*rx).multiplyScalar(size*.72));
        plant.add(stick(center,tip,thick*.19,.009,bark));
        if(look.wither===3 && j%3===0) addLeaf(tip,tip.clone().sub(center),size*.31,.5);
      }
      if (look.wither < 2) {
        const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1, distant ? 0 : 1), inner);
        core.scale.set(rx * size * 0.8, ry * size * 0.74, rx * size * 0.8);
        core.position.copy(center);
        plant.add(core);
      }
      const count = look.wither===3 ? 0 : Math.round(((distant ? 40 : 205) / blobs.length + (distant ? 6 : 31) * rx) * wither.keep);
      for (let i = 0; i < count; i += 1) {
        const y = 1 - (2 * (i + 0.5)) / count;
        const ring = Math.sqrt(1 - y * y);
        const angle = i * 2.39996 + random() * 0.5;
        const out = new THREE.Vector3(Math.cos(angle) * ring, y, Math.sin(angle) * ring);
        const spot = out.clone().multiply(new THREE.Vector3(rx, ry, rx)).multiplyScalar(size * (look.wither > 1 ? .62 : .85)).add(center);
        addLeaf(spot, out.add(new THREE.Vector3(0, 0.35, 0)), size * ((.29 + random() * .22)*Math.sqrt(rx)*(shape==="디지털·AI 활용" ? .63 : 1)), (y + 1) * 0.38 + random() * 0.24);
      }

    }
    if ((stage >= 4 || mood.season===0) && look.wither < 2) {
      // 거목은 사과꽃이 핀다.
      const flowers = new THREE.InstancedMesh(blossom(), paper("#fff3ee"), blobs.length * 9);
      blobs.forEach(({ at, rx, ry }, b) => {
        for (let i = 0; i < 9; i += 1) {
          const angle = random() * Math.PI * 2;
          const y = random() * 1.4 - 0.4;
          const ring = Math.sqrt(Math.max(0, 1 - y * y));
          place.rotation.set(-.3, Math.PI/2-angle, angle,"YXZ");
          place.scale.setScalar(size*(stage===4 ? .117 : .074));
          place.position.set(Math.cos(angle) * ring * rx, y * ry, Math.sin(angle) * ring * rx).multiplyScalar(size);
          place.position.addScaledVector(at, size).add(new THREE.Vector3(fork.x, crownBase + size * 0.55, fork.z));
          place.updateMatrix();
          flowers.setMatrixAt(b * 9 + i, place.matrix);
        }
      });
      plant.add(flowers);
    }
  }

  // 많이 시들면 떨어진 잎이 바닥에 쌓인다.
  if (look.wither >= 2 && stage > 0) {
    for (let i = 0; i < look.wither * 12; i += 1) {
      const angle = random() * Math.PI * 2;
      const far = (pot ? 0.15 : 0.3) + random() * (pot ? 0.5 : 1.3);
      addLeaf(new THREE.Vector3(Math.cos(angle) * far, 0.04, Math.sin(angle) * far), new THREE.Vector3(0, 1, 0), 0.2, 0, false);
    }
  }
  const mesh = new THREE.InstancedMesh(leafShape(), white, leaves.length);
  leaves.forEach((matrix, i) => {
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, colors[i]);
  });
  plant.add(mesh);
  bindPaper(plant);
  // 실제 꼭대기에 맞춰 정규화해야 수관이 달라도 비교선이 맞는다.
  let top = 0;
  const point = new THREE.Vector3();
  const matrix = new THREE.Matrix4();
  for (const piece of plant.children) {
    if (!(piece instanceof THREE.Mesh)) continue;
    const pos = piece.geometry.attributes.position;
    for (let i=0; i<(piece instanceof THREE.InstancedMesh ? piece.count : 1); i++) {
      if (piece instanceof THREE.InstancedMesh) piece.getMatrixAt(i,matrix);
      else matrix.identity();
      for(let j=0;j<pos.count;j++) top=Math.max(top,point.fromBufferAttribute(pos,j).applyMatrix4(matrix).y);
    }
  }
  plant.scale.setScalar(height / Math.max(.001,top));
  addDecorations(plant, decorations, top);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(pot ? 0.9 : 0.5 + height * 0.25, 24),
    new THREE.MeshBasicMaterial({ color: "#2c2a14", transparent: true, opacity: 0.2, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;
  shadow.name = "shadow";
  group.add(shadow);

  const lit = new Set<THREE.MeshLambertMaterial>();
  group.traverse((child) => {
    if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshLambertMaterial) lit.add(child.material);
  });
  const glowBase = new Map([...lit].map(m=>[m,m.emissive.getHex()]));
  const phase = random() * 6;
  const name = shape ? SHAPES[shape] : "기본";
  group.name = `${name} ${length}cm`;
  return {
    group,
    height: height + base,
    sway: (time) => {
      plant.rotation.z = Math.sin(time * 0.9 + phase) * 0.014;
      plant.rotation.x = Math.sin(time * 0.7 + phase) * 0.01;
    },
    glow: (on) => lit.forEach((material) => material.emissive.set(on ? 0x76601a : (glowBase.get(material) ?? 0))),
  };
}

// 활동을 모으면 열리는 장식
function addDecorations(plant: THREE.Group, ids: DecorationId[], top: number) {
  const add = (x: number, y: number, z: number, geometry: THREE.BufferGeometry, color: string) => {
    const mesh = new THREE.Mesh(geometry, paper(color));
    mesh.position.set(x, y, z);
    plant.add(mesh);
    return mesh;
  };
  if (ids.includes("ribbon")) {
    for (const side of [-1, 1]) {
      const wing = add(side * 0.1, 0.22, 0.14, new THREE.ConeGeometry(0.08, 0.18, 4), "#c8553d");
      wing.rotation.z = (side * Math.PI) / 2;
    }
  }
  if (ids.includes("bird")) {
    add(0.16, top + 0.08, 0, new THREE.SphereGeometry(0.1, 8, 6), "#3f7fa6").scale.set(1.5, 1, 1);
    add(0.32, top + 0.15, 0, new THREE.SphereGeometry(0.065, 8, 6), "#3f7fa6");
    add(0.4, top + 0.15, 0, new THREE.ConeGeometry(0.025, 0.07, 5), "#e3a53a").rotation.z = -Math.PI / 2;
  }
  if (ids.includes("lamp")) {
    const lamp = add(-0.36, top * 0.5, 0.36, new THREE.SphereGeometry(0.1, 10, 8), "#f2b84b");
    (lamp.material as THREE.MeshLambertMaterial).emissive.set("#a86f10");
  }
  if (ids.includes("nest")) {
    const nest = add(-0.1, top - 0.02, 0.1, new THREE.TorusGeometry(0.15, 0.06, 6, 12), "#7a5c2e");
    nest.rotation.x = Math.PI / 2;
    add(-0.14, top + 0.04, 0.1, new THREE.SphereGeometry(0.055, 8, 6), "#fffaf0");
    add(-0.05, top + 0.04, 0.12, new THREE.SphereGeometry(0.055, 8, 6), "#fffaf0");
  }
  if (ids.includes("bench")) {
    add(0.62, 0.17, 0.3, new THREE.BoxGeometry(0.5, 0.04, 0.16), "#8a6334");
    add(0.62, 0.3, 0.23, new THREE.BoxGeometry(0.5, 0.1, 0.03), "#8a6334");
    for (const x of [0.42, 0.82]) add(x, 0.08, 0.3, new THREE.BoxGeometry(0.04, 0.16, 0.14), "#6d4b25");
  }
}

// 둘러보기에서 응원을 보낼 때 쓰는 물뿌리개. 주둥이가 왼쪽을 본다.
export function makeWateringCan() {
  const can = new THREE.Group();
  const tin = paper("#4f8a7c");
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.5, 14), tin);
  body.position.y = 0.25;
  const spout = stick(new THREE.Vector3(-0.28, 0.14, 0), new THREE.Vector3(-0.72, 0.56, 0), 0.08, 0.05, tin);
  const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.06, 0.1, 12), paper("#e2c487"));
  rose.position.set(-0.76, 0.6, 0);
  rose.rotation.z = 0.8;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 6, 16, Math.PI * 1.15), tin);
  handle.position.set(0.24, 0.36, 0);
  handle.rotation.z = -1.9;
  can.add(body, spout, rose, handle);
  for (const y of [.06,.45,.51]) {
    const band=new THREE.Mesh(new THREE.TorusGeometry(y<.2?.34:.31,.017,5,18),paper("#d9b973"));
    band.rotation.x=Math.PI/2;
    band.position.y=y;
    can.add(band);
  }
  const loop=new THREE.Mesh(new THREE.TorusGeometry(.28,.028,6,18,Math.PI),tin);
  loop.position.y=.48;
  can.add(loop);
  bindPaper(can);
  return can;
}
