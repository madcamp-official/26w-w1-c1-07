import * as THREE from "three";
import type { Mood } from "@/lib/mood";
import { addWorld, createStage, worldColors, type Stage } from "@/lib/three/stage";
import { distantTree, makeTree, makeWateringCan, type TreeLook, type TreeModel } from "@/lib/three/tree";

// 화면마다 쓰는 3D 장면. 모두 상자(box)에 그리고, stop()으로 치운다.
type Base = { mood: Mood; still: boolean };
export type Scene = { stop: () => void };

// ── 나무 한 그루: 내 방의 화분 ──────────────────────────────────
// 방 그림의 화분 위에 실제 크기 비율로 세운다.
const ROOM_HEIGHT = 5.4; // 상자의 높이에 해당하는 3D 길이

export function mountTree(
  box: HTMLElement,
  { tree, mood, still }: Base & { tree: TreeLook },
): Scene & Pick<Stage, "sharpen"> {
  const stage = createStage(box, mood, 24);
  const model = makeTree(tree, mood);
  // 화분 안에는 땅에 지는 그림자가 없다.
  const shadow = model.group.getObjectByName("shadow");
  if (shadow) shadow.visible = false;
  stage.scene.add(model.group);
  stage.onSize(() => {
    const far = ROOM_HEIGHT / 2 / Math.tan((stage.camera.fov * Math.PI) / 360);
    stage.camera.position.set(0, ROOM_HEIGHT / 2, far);
    stage.camera.lookAt(0, ROOM_HEIGHT / 2, 0);
  });
  stage.onFrame((time) => {
    if (!still) model.sway(time);
  });
  return stage;
}

// ── 나무 두 그루: 비교 ──────────────────────────────────────────
export function mountPair(
  box: HTMLElement,
  { trees, mood, still }: Base & { trees: [TreeLook, TreeLook] },
): Scene {
  const stage = createStage(box, mood, 26);
  const drift = addWorld(box, stage, mood, still);
  const models = trees.map((tree, i) => {
    const model = makeTree(tree, mood, true);
    stage.scene.add(model.group);
    // 꼭대기 높이를 반대쪽까지 잇는 점선
    for (let n = 0; n < 40; n += 1) {
      const dash = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.025, 0.01),
        new THREE.MeshBasicMaterial({ color: i === 0 ? "#3f623d" : "#9a5238", fog: false }),
      );
      dash.position.set((n - 19.5) * 0.295, model.height, -0.6);
      stage.scene.add(dash);
    }
    return model;
  });
  const highest = Math.max(...models.map(({ height }) => height));
  stage.onSize((aspect) => {
    const height = Math.max(3.6, highest * 1.42, 7 / aspect);
    // 이름표(왼쪽 31%, 오른쪽 69%) 바로 위에 나무가 서게 한다.
    const gap = (height * aspect * 0.38) / 2;
    models[0].group.position.x = -gap;
    models[1].group.position.x = gap;
    const far = height / 2 / Math.tan((stage.camera.fov * Math.PI) / 360);
    stage.camera.position.set(0, height * 0.36, far);
    stage.camera.lookAt(0, height * 0.29, 0);
  });
  stage.onFrame((time) => {
    drift(time);
    if (!still) models.forEach((model) => model.sway(time));
  });
  return stage;
}

// ── 이름표와 선택: 둘러보기와 그룹의 숲이 함께 쓴다 ────────────────
type Spot = {
  id: string;
  object: THREE.Object3D;
  width: number;
  glow: (on: boolean) => void;
  label: HTMLElement | null;
};

function createSpots(box: HTMLElement, stage: Stage, onPick: (id: string) => void) {
  const spots: Spot[] = [];
  const hits: THREE.Mesh[] = [];
  let hot = "";
  const point = new THREE.Vector3();
  const front = new THREE.Vector3();

  function light(id: string) {
    if (id === hot) return;
    hot = id;
    for (const spot of spots) {
      spot.glow(spot.id === id);
      spot.label?.toggleAttribute("data-hot", spot.id === id);
    }
    box.style.cursor = id ? "pointer" : "";
  }
  const find = (event: MouseEvent) =>
    (stage.ray(event.clientX, event.clientY).intersectObjects(hits)[0]?.object.name as string) ?? "";

  // 끌었다가 뗀 것은 선택으로 보지 않는다.
  let from = { x: 0, y: 0 };
  stage.listen("pointerdown", (event) => (from = { x: event.clientX, y: event.clientY }));
  stage.listen("pointermove", (event) => {
    if (event.buttons > 0) return;
    const label = (event.target as HTMLElement).closest<HTMLElement>("[data-spot]");
    light(label?.dataset.spot ?? (event.target instanceof HTMLCanvasElement ? find(event) : ""));
  });
  stage.listen("pointerleave", () => light(""));
  stage.listen("click", (event) => {
    if (!(event.target instanceof HTMLCanvasElement)) return;
    if (Math.hypot(event.clientX - from.x, event.clientY - from.y) > 6) return;
    const id = find(event);
    if (id) onPick(id);
  });

  return {
    add(id: string, object: THREE.Object3D, width: number, height: number, glow: (on: boolean) => void) {
      // 나뭇잎 사이를 눌러도 선택되도록 보이지 않는 원통을 씌운다.
      const hit = new THREE.Mesh(new THREE.CylinderGeometry(width, width * 0.8, height, 8));
      hit.visible = false;
      hit.name = id;
      hit.position.y = height / 2;
      object.add(hit);
      hits.push(hit);
      spots.push({ id, object, width, glow, label: box.querySelector(`[data-spot="${id}"]`) });
    },
    // 이름을 나무 밑동의 바로 앞에 쓴다. 멀리 있는 나무일수록 작게 쓴다.
    place(near: number, far: number) {
      const taken: { x: number; y: number; w: number; h: number }[] = [];
      const shown = spots.flatMap(({ object, label, width }) => {
        if (!label) return [];
        object.getWorldPosition(point);
        front.subVectors(stage.camera.position, point).setY(0).normalize();
        point.addScaledVector(front, width * object.scale.x * 0.7);
        const { x, y, depth, visible } = stage.project(point);
        const show = visible && object.scale.x > 0.2;
        label.style.visibility = show ? "visible" : "hidden";
        return show ? [{ label, x, y, depth }] : [];
      });
      // 가까운 나무의 이름부터 자리를 정한다. 겹치면 조금만 내려, 자기 나무에서 멀어지지 않게 한다.
      for (const { label, x, y, depth } of shown.sort((a, b) => a.depth - b.depth)) {
        const size = 1.15 - Math.max(0, Math.min(1, (depth - near) / (far - near))) * 0.4;
        const w = (label.offsetWidth * size) / 2;
        const h = label.offsetHeight * size;
        const left = Math.max(w, Math.min(stage.size.width - w, x));
        const top = Math.min(stage.size.height - h - 4, y);
        const isFree = (at: number) =>
          !taken.some((other) => Math.abs(other.x - left) < w + other.w && at < other.y + other.h && other.y < at + h);
        const row = [0, 9, 18, -9].map((move) => top + move).find(isFree) ?? top;
        taken.push({ x: left, y: row, w, h });
        label.style.transform = `translate(${left}px, ${row}px) translate(-50%, 0) scale(${size})`;
        label.style.zIndex = String(Math.round(1000 - depth * 10));
      }
    },
  };
}

// ── 둘러보기 ─────────────────────────────────────────────────
export type ForestData = {
  me: TreeLook;
  // near: 내 나무와 비슷한 정도(0~1). 비슷할수록 가까이 놓는다.
  friends: (TreeLook & { near: number })[];
  groups: { id: string; trees: TreeLook[] }[];
};
export type ForestHandle = Scene & {
  carry: (on: boolean) => void;
  pour: (id: string) => Promise<void>;
};
export const CAN = "can";
const FRIEND_SIZE = 0.72;
const FLAT = 0.72; // 앞뒤로 눌린 타원으로 돌아야 앞을 지날 때도 화면 안에 있다.
const MAX_PUSH = 0.12; // 스크롤로 돌릴 때의 가장 빠른 속도. 1초에 한 바퀴를 조금 넘는다.
const GROUP_ARC = 2; // 그룹의 숲은 뒤쪽의 이 각도 안에서만 지나간다.

export function mountForest(
  box: HTMLElement,
  { me, friends, groups, mood, still, onPick }: Base & ForestData & { onPick: (id: string) => void },
): ForestHandle {
  const stage = createStage(box, mood);
  const { scene, camera } = stage;
  const drift = addWorld(box, stage, mood, still);
  const spots = createSpots(box, stage, onPick);
  const models: TreeModel[] = [];
  const grow = (look: TreeLook, pot = false) => {
    const model = makeTree(look, mood, pot);
    models.push(model);
    return model;
  };

  const mine = grow(me, true);
  scene.add(mine.group);
  spots.add("me", mine.group, 1, mine.height, mine.glow);

  const can = makeWateringCan();
  const canHome = new THREE.Vector3(1.75, 0, 0.9);
  can.position.copy(canHome);
  scene.add(can);
  const canMaterials: THREE.MeshLambertMaterial[] = [];
  can.traverse((child) => {
    if (child instanceof THREE.Mesh) canMaterials.push(child.material as THREE.MeshLambertMaterial);
  });
  if (friends.length > 0 || groups.length > 0) {
    spots.add(CAN, can, 0.6, 0.9, (on) =>
      canMaterials.forEach((material) => material.emissive.set(on ? "#6b5617" : "#000000")),
    );
  } else can.visible = false;

  // 내 나무를 둘러싼 길
  const path = new THREE.Mesh(
    new THREE.RingGeometry(5.5, 5.62, 80),
    new THREE.MeshBasicMaterial({ color: "#fff7df", transparent: true, opacity: 0.4 }),
  );
  path.rotation.x = -Math.PI / 2;
  path.scale.y = FLAT;
  path.position.y = 0.02;
  scene.add(path);

  const around = friends.map((friend, i) => {
    const model = grow(friend);
    model.group.scale.setScalar(FRIEND_SIZE);
    scene.add(model.group);
    spots.add(friend.id, model.group, 0.95, model.height, model.glow);
    return { id: friend.id, model, angle: (i / friends.length) * Math.PI * 2, far: 5 + (1 - friend.near) * 4 };
  });
  const woods = groups.map(({ id, trees }, i) => {
    const wood = new THREE.Group();
    const inside = trees.slice(0, 9).map((look, n) => {
      const model = distantTree(look,mood);
      const away = n === 0 ? 0 : 1.5 + (n > 5 ? 1.2 : 0);
      model.group.position.set(Math.cos(n * 1.26) * away, 0, Math.sin(n * 1.26) * away);
      wood.add(model.group);
      return model;
    });
    scene.add(wood);
    spots.add(id, wood, 2.4, 4, (on) => inside.forEach((model) => model.glow(on)));
    return { wood, angle: ((i + 0.5) / groups.length - 0.5) * GROUP_ARC };
  });

  const drops = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.04, 6, 5),
    new THREE.MeshBasicMaterial({ color: "#8cc9e6" }),
    30,
  );
  drops.visible = false;
  drops.frustumCulled = false;
  scene.add(drops);
  const sparkle=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.064),
    new THREE.MeshBasicMaterial({color:"#fff3c4"}),16);
  sparkle.frustumCulled=false;
  sparkle.visible=false;
  scene.add(sparkle);

  const view = { spin: 0, push: 0, tilt: 0.36, distance: 19 };
  stage.onSize((aspect) => {
    view.distance = 19 * Math.max(1, 1.45 / aspect);
    // 좁은 화면에서는 멀리서 보므로 안개도 그만큼 뒤로 민다.
    scene.fog = new THREE.Fog(worldColors(mood).horizon, view.distance - 4, view.distance + 43);
  });
  stage.listen(
    "wheel",
    (event) => {
      event.preventDefault();
      // 좌우로 밀면 앞쪽 나무가 손가락을 따라 빠르게 돈다. 위아래 스크롤은 천천히 돌린다.
      const sideways = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      const force = sideways
        ? Math.max(-200, Math.min(200, -event.deltaX)) * 0.0006
        : Math.max(-80, Math.min(80, event.deltaY)) * 0.00028;
      view.push = Math.max(-MAX_PUSH, Math.min(MAX_PUSH, view.push + force));
    },
    { passive: false },
  );
  stage.listen("pointermove", (event) => {
    if (event.buttons === 0) return;
    view.push = 0;
    view.spin += event.movementX * 0.006;
    view.tilt = Math.max(0.12, Math.min(0.85, view.tilt + event.movementY * 0.003));
  });
  // 이름표를 키보드로 고르는 동안에는 멈춘다.
  let paused = false;
  stage.listen("focusin", () => (paused = true));
  stage.listen("focusout", () => (paused = false));
  stage.listen("keydown", (event) => {
    if (event.key === "ArrowLeft") view.push -= 0.02;
    if (event.key === "ArrowRight") view.push += 0.02;
  });

  // 물뿌리개: 들고 있으면 커서를 따라다니고, 나무를 고르면 그 위에서 물을 준다.
  let carrying = false;
  const hand = new THREE.Vector3(1.4, 2.2, 3);
  stage.listen("pointermove", (event) => {
    if (!carrying) return;
    const { ray } = stage.ray(event.clientX, event.clientY);
    ray.at(view.distance * 0.72, hand);
    hand.y -= 0.25;
  });
  let pouring: { target: TreeModel; start: number; done: () => void } | null = null;

  const place = new THREE.Object3D();
  const goal = new THREE.Vector3();
  const wrap = (angle: number, size: number) => ((((angle + size / 2) % size) + size) % size) - size / 2;
  stage.onFrame((time, step) => {
    drift(time);
    if (!still) models.forEach((model) => model.sway(time));
    if (!still && !paused && !carrying && !pouring) view.spin += step * 0.07;
    view.spin += view.push * step * 60; // 화면의 주사율이 달라도 같은 빠르기로 돈다.
    view.push *= Math.pow(0.03, step);

    for (const { model, angle, far } of around) {
      const now = angle + view.spin;
      model.group.position.set(Math.sin(now) * far, 0, Math.cos(now) * far * FLAT);
    }
    for (const { wood, angle } of woods) {
      // 뒤쪽 호의 끝에 닿으면 작아졌다가 반대쪽에서 다시 나온다.
      const now = wrap(angle - view.spin * 0.45, GROUP_ARC);
      const edge = Math.min(1, (GROUP_ARC / 2 - Math.abs(now)) / 0.16);
      wood.position.set(Math.sin(now) * 17, 0, -Math.cos(now) * 17);
      wood.scale.setScalar(Math.max(0.01, edge) * 0.7);
    }
    camera.position.set(0, 1.5 + Math.sin(view.tilt) * view.distance, Math.cos(view.tilt) * view.distance);
    camera.lookAt(0, 1.9, 0);

    let tip = 0;
    if (pouring) {
      const passed = time - pouring.start;
      goal.copy(pouring.target.group.position);
      goal.add(new THREE.Vector3(0.85, pouring.target.height * FRIEND_SIZE + 0.35, 0.3));
      tip = passed > 0.5 && passed < 2.1 ? 0.75 : 0;
      drops.visible = passed > 0.8 && passed < 2.2;
      for (let i = 0; i < 30; i += 1) {
        const fall = (passed * 1.6 + i / 30) % 1;
        place.position.copy(can.position);
        place.position.x += -0.75 - fall * 0.25 + ((i * 7) % 5) * 0.05;
        place.position.y += 0.1 - fall * fall * (pouring.target.height * FRIEND_SIZE + 0.2);
        place.position.z += ((i * 3) % 5) * 0.07 - 0.14;
        place.updateMatrix();
        drops.setMatrixAt(i, place.matrix);
      }
      drops.instanceMatrix.needsUpdate = true;
      sparkle.visible=passed>1.2 && passed<2.6;
      for(let i=0;i<16;i++){
        const t=(passed+i*.23)%1;
        place.position.copy(pouring.target.group.position);
        place.position.x+=Math.sin(i*2.4)*.85;
        place.position.z+=Math.cos(i*2.4)*.85;
        place.position.y+=t*pouring.target.height*FRIEND_SIZE;
        place.scale.set(.65,1.9,.65).multiplyScalar(Math.sin(t*Math.PI));
        place.updateMatrix();
        sparkle.setMatrixAt(i,place.matrix);
      }
      place.scale.setScalar(1);
      sparkle.instanceMatrix.needsUpdate=true;
      pouring.target.glow(passed > 1.2);
      if (passed > 2.6) {
        pouring.target.glow(false);
        pouring.done();
        pouring = null;
        drops.visible = false;
      }
    } else goal.copy(carrying ? hand : canHome);
    can.position.lerp(goal, still ? 1 : Math.min(1, step * 9));
    can.rotation.z += (tip - can.rotation.z) * Math.min(1, step * 8);
    spots.place(view.distance - 7, view.distance + 17);
  });

  return {
    stop: () => {
      pouring?.done();
      stage.stop();
    },
    carry: (on) => (carrying = on),
    pour: (id) => {
      const target = around.find((spot) => spot.id === id)?.model;
      if (!target || still) return Promise.resolve();
      return new Promise((done) => (pouring = { target, start: performance.now() / 1000, done }));
    },
  };
}

// ── 그룹의 숲: 나무 사이를 걸어 다닌다 ────────────────────────────
export function mountGrove(
  box: HTMLElement,
  { trees, mine, mood, still, onPick }: Base & { trees: TreeLook[]; mine: string; onPick: (id: string) => void },
): Scene {
  const stage = createStage(box, mood, 42);
  const { scene, camera } = stage;
  const drift = addWorld(box, stage, mood, still);
  const spots = createSpots(box, stage, onPick);
  // 내 나무를 가운데에 두고 나머지를 해바라기 씨처럼 둘러 심는다.
  const order = [...trees].sort((a, b) => Number(b.id === mine) - Number(a.id === mine));
  const models = order.map((look, i) => {
    const model = makeTree(look, mood);
    const far = 2.1 * Math.sqrt(i);
    model.group.position.set(Math.cos(i * 2.4) * far, 0, Math.sin(i * 2.4) * far);
    scene.add(model.group);
    spots.add(look.id, model.group, 0.95, model.height, model.glow);
    return model;
  });
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.06, 1.12, 64),
    new THREE.MeshBasicMaterial({ color: "#ffe08a", transparent: true, opacity: 0.9, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  const halo = new THREE.PointLight("#ffdf8c", 5, 5);
  halo.position.set(0, 2.6, 1.4);
  scene.add(ring, halo);
  const wash = new THREE.Mesh(new THREE.RingGeometry(.78,1.36,64),
    new THREE.MeshBasicMaterial({color:"#ffcf52",transparent:true,opacity:.32,depthWrite:false}));
  wash.rotation.x=-Math.PI/2;
  wash.position.y=.02;
  scene.add(wash);

  const edge = 2.1 * Math.sqrt(order.length) + 7;
  const walk = { x: 0, z: Math.min(edge, 8.5), yaw: 0, pitch: -0.08, speed: 0, side: 0 };
  function step(ahead: number, side: number) {
    walk.speed = Math.max(-0.3, Math.min(0.3, walk.speed + ahead));
    walk.side = Math.max(-0.3, Math.min(0.3, walk.side + side));
  }
  stage.listen(
    "wheel",
    (event) => {
      event.preventDefault();
      step(Math.max(-60, Math.min(60, -event.deltaY)) * 0.0006, Math.max(-60, Math.min(60, event.deltaX)) * 0.0006);
    },
    { passive: false },
  );
  stage.listen("pointermove", (event) => {
    if (event.buttons === 0) return;
    walk.yaw += event.movementX * 0.004;
    walk.pitch = Math.max(-0.5, Math.min(0.4, walk.pitch + event.movementY * 0.003));
  });
  stage.listen("keydown", (event) => {
    const moves: Record<string, [number, number]> = {
      ArrowUp: [0.06, 0],
      ArrowDown: [-0.06, 0],
      ArrowLeft: [0, -0.06],
      ArrowRight: [0, 0.06],
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    step(...move);
  });
  const ahead = new THREE.Vector3();
  stage.onFrame((time, passed) => {
    drift(time);
    if (!still) {
      models.forEach((model) => model.sway(time));
      ring.scale.setScalar(1 + Math.sin(time * 2) * 0.04);
    }
    const slow = Math.pow(0.02, passed);
    walk.speed *= slow;
    walk.side *= slow;
    walk.x += -Math.sin(walk.yaw) * walk.speed + Math.cos(walk.yaw) * walk.side;
    walk.z += -Math.cos(walk.yaw) * walk.speed - Math.sin(walk.yaw) * walk.side;
    const far = Math.hypot(walk.x, walk.z);
    if (far > edge) {
      walk.x *= edge / far;
      walk.z *= edge / far;
    }
    camera.position.set(walk.x, 1.9, walk.z);
    ahead.set(-Math.sin(walk.yaw), Math.tan(walk.pitch), -Math.cos(walk.yaw));
    camera.lookAt(ahead.add(camera.position));
    spots.place(4, 18);
  });
  return stage;
}
