import * as THREE from "three";
import { randomOf } from "./tree";
import type { Mood } from "@/lib/mood";

// 계절과 시간대에 따른 바깥 풍경의 색
const GROUND = ["#b9cf93", "#8fb36b", "#cdb277", "#d3dfe2"];
const HILLS = ["#8fae86", "#5f8f66", "#b98a55", "#9db4bd"];
const PETALS = ["#efb7c3", "#a9c676", "#cf8038", "#ffffff"];
const LIGHT = [
  { sky: "#a9d3e6", horizon: "#eef3e2", sun: "#fff3d6", power: 2, ambient: 1.25, tint: "#ffffff", dark: 0 },
  { sky: "#8a86ad", horizon: "#f3bd8c", sun: "#ffb877", power: 1.9, ambient: 1.1, tint: "#f0b483", dark: 0.14 },
  { sky: "#1f2c4d", horizon: "#4b5f80", sun: "#a9bfec", power: 1.1, ambient: 1.05, tint: "#26365a", dark: 0.5 },
];

export function worldColors({ season, light }: Mood) {
  const now = LIGHT[light];
  const tint = (color: string) => new THREE.Color(color).lerp(new THREE.Color(now.tint), now.dark);
  return { ...now, ground: tint(GROUND[season]), hills: tint(HILLS[season]), petal: PETALS[season] };
}

export type Stage = {
  size: {width:number;height:number};
  sharpen: (times:number)=>void;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  // 매 프레임 부른다. 시간은 초 단위다.
  onFrame: (draw: (time: number, step: number) => void) => void;
  onSize: (fit: (aspect: number) => void) => void;
  // 물체의 자리가 상자 안의 어디에 보이는지
  project: (point: THREE.Vector3) => { x: number; y: number; depth: number; visible: boolean };
  ray: (x: number, y: number) => THREE.Raycaster;
  listen: <K extends keyof HTMLElementEventMap>(
    type: K,
    handler: (event: HTMLElementEventMap[K]) => void,
    options?: AddEventListenerOptions,
  ) => void;
  stop: () => void;
};

// 상자 안에 3D 화면을 만든다. 3D를 쓸 수 없는 브라우저에서는 오류를 던진다.
export function createStage(box: HTMLElement, mood: Mood, fov = 32): Stage {
  const surface = document.createElement("canvas");
  const context = surface.getContext("webgl2", { antialias: true, alpha: true });
  if (!context) throw new Error("WebGL2를 사용할 수 없습니다.");
  const renderer = new THREE.WebGLRenderer({ canvas: surface, context, alpha: true });
  const density = Math.min(box.matches(".forest") ? 1.25 : 2, window.devicePixelRatio);
  renderer.setPixelRatio(density);
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  box.prepend(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 120);
  const { sun, power, ambient, horizon } = worldColors(mood);
  const light = new THREE.DirectionalLight(sun, power);
  light.position.set(-5, 9, 7);
  scene.add(light, new THREE.HemisphereLight("#ffffff", horizon, ambient));

  let draw: (time: number, step: number) => void = () => {};
  let fit: (aspect: number) => void = () => {};
  const size = { width: 1, height: 1 };
  function resize() {
    if (box.clientWidth === 0 || box.clientHeight === 0) return;
    size.width = box.clientWidth;
    size.height = box.clientHeight;
    renderer.setSize(size.width, size.height);
    camera.aspect = size.width / size.height;
    fit(camera.aspect);
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(box);

  // 화면 밖에 있을 때는 그리지 않는다.
  let shown = true;
  const watcher = new IntersectionObserver(([entry]) => (shown = entry.isIntersecting));
  watcher.observe(box);

  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    const step = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!shown) return;
    draw(now / 1000, step);
    renderer.render(scene, camera);
  });

  const removers: (() => void)[] = [];
  const point = new THREE.Vector3();
  const caster = new THREE.Raycaster();
  return {
    scene,
    size,
    sharpen: (times) => renderer.setPixelRatio(Math.min(4, density * times)),
    camera,
    onFrame: (next) => (draw = next),
    onSize: (next) => {
      fit = next;
      resize();
    },
    project: (at) => {
      point.copy(at).project(camera);
      return {
        x: ((point.x + 1) / 2) * size.width,
        y: ((1 - point.y) / 2) * size.height,
        depth: camera.position.distanceTo(at),
        visible: point.z < 1 && Math.abs(point.x) < 1.1 && Math.abs(point.y) < 1.1,
      };
    },
    ray: (x, y) => {
      const area = canvas.getBoundingClientRect();
      caster.setFromCamera(
        new THREE.Vector2(((x - area.left) / area.width) * 2 - 1, 1 - ((y - area.top) / area.height) * 2),
        camera,
      );
      return caster;
    },
    listen: (type, handler, options) => {
      box.addEventListener(type, handler, options);
      removers.push(() => box.removeEventListener(type, handler, options));
    },
    stop: () => {
      removers.forEach((remove) => remove());
      observer.disconnect();
      watcher.disconnect();
      renderer.setAnimationLoop(null);
      const maps=new Set<THREE.Texture>();
      scene.traverse((child) => {
        if (!(child instanceof THREE.Mesh || child instanceof THREE.Points)) return;
        child.geometry.dispose();
        [child.material].flat().forEach((material: THREE.Material) => {
          if(material instanceof THREE.MeshLambertMaterial && material.map) maps.add(material.map);
          material.dispose();
        });
        if (child instanceof THREE.InstancedMesh) child.dispose();
      });
      maps.forEach(map=>map.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}

// 땅과 먼 산, 하늘, 흩날리는 꽃잎이나 눈을 놓는다.
function meadow(season: number) {
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=1024;
  const ctx=canvas.getContext("2d")!;
  const random=randomOf("meadow");
  ctx.fillStyle="#fff";
  ctx.fillRect(0,0,1024,1024);
  ctx.lineWidth=48;
  ctx.strokeStyle="#d2975940";
  ctx.beginPath();
  ctx.moveTo(230,0);
  ctx.bezierCurveTo(230,325,910,620,230,1024);
  ctx.stroke();
  for(let i=0;i<590;i++){
    const x=random()*1024,y=random()*1024;
    ctx.fillStyle=season===3?"#66789749":"#64723455";
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.lineTo(x-6,y-9);
    ctx.lineTo(x,y-3);
    ctx.lineTo(x+5,y-12);
    ctx.fill();
    if(i%4===0){
      ctx.fillStyle=i%8?"#655c4c46":"#ffae52bf";
      ctx.beginPath();
      ctx.ellipse(x,y,i%8?6:3,3,0,0,Math.PI*2);
      ctx.fill();
    }
  }
  ctx.fillStyle="#35260c21";
  for(let i=0;i<96000;i++) ctx.fillRect(random()*1024,random()*1024,2,2);
  const map=new THREE.CanvasTexture(canvas);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.set(7,7);
  return map;
}

export function addWorld(box: HTMLElement, { scene }: Stage, mood: Mood, still: boolean) {
  const colors = worldColors(mood);
  box.style.background = `linear-gradient(${colors.sky}, ${colors.horizon} 62%)`;
  if(mood.light===2){
    const rand=randomOf("lanterns");
    const dots=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.044,0),new THREE.MeshBasicMaterial({color:"#ffe29a"}),68);
    for(let i=0;i<68;i++) dots.setMatrixAt(i,new THREE.Matrix4().makeTranslation(rand()*26-13,rand()*1.6+.15,rand()*22-16));
    scene.add(dots);
  }
  scene.fog = new THREE.Fog(colors.horizon, 15, 62);
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(60, 48),
    new THREE.MeshLambertMaterial({ color: colors.ground, map:meadow(mood.season) }),
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  for (let i = 0; i < 22; i += 1) {
    const hill = new THREE.Mesh(
      new THREE.SphereGeometry(1, 12, 6),
      new THREE.MeshLambertMaterial({ color: colors.hills, flatShading: true }),
    );
    const angle = (i / 22) * Math.PI * 2;
    hill.scale.set(8, 1.7 + ((i * 7) % 5) * 0.43, 5);
    hill.position.set(Math.sin(angle) * 33, -0.4, Math.cos(angle) * 33);
    hill.rotation.y = angle;
    scene.add(hill);
  }

  const count = still ? 0 : 46;
  const petals = new THREE.InstancedMesh(
    new THREE.CircleGeometry(0.06, mood.season === 3 ? 8 : 4),
    new THREE.MeshBasicMaterial({ color: colors.petal, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
    count,
  );
  petals.frustumCulled = false;
  scene.add(petals);
  const place = new THREE.Object3D();
  return (time: number) => {
    for (let i = 0; i < count; i += 1) {
      const fall = (time * (0.35 + (i % 5) * 0.06) + i * 1.7) % 8;
      place.position.set(
        ((i * 3.7) % 20) - 10 + Math.sin(time * 0.6 + i) * 0.5,
        8 - fall,
        ((i * 5.3) % 16) - 8,
      );
      place.rotation.set(time + i, time * 0.7 + i, 0);
      place.updateMatrix();
      petals.setMatrixAt(i, place.matrix);
    }
    petals.instanceMatrix.needsUpdate = true;
  };
}
