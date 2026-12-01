"use client";

// 살아 숨 쉬는 3D 제주. 실제 데이터가 움직임이 됩니다.
//   풍차 속도 = 제주시 풍속 · 바다 높이 = 제주항 실측 조위 · 해와 달 = 지금 시각으로 계산한 실제 자리
//   달 모양 = 천문연구원 달 나이 · 한라산 눈 = 한라산 칸 기온이 영하일 때 · 우주 집 = 제주 하늘 위에 있을 때만
// 데이터가 없으면 지어내지 않고 멈추거나 기본 모습으로 둡니다. 계산은 lib/scene.ts(테스트 있음).
// 섬 모델은 수업 자료(jeju-hanbakwi)의 fantasy_jeju.glb 를 씁니다. 브라우저에서만 동작하므로 JejuSceneView 로 불러옵니다.
import { useEffect, useRef, useState } from "react";
import SunCalc from "suncalc";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { cameraPullBack, lngLatToModel, MODEL_URL } from "@/lib/jejuModel";
import type { JejuNow } from "@/lib/now";
import {
  bearingDeg,
  daynessFromSun,
  hasSnow,
  issAboveJeju,
  issElevationDeg,
  JEJU,
  moonPhase,
  tideToSeaY,
  VIEWPOINTS,
  windToSpin,
  type ViewpointId,
} from "@/lib/scene";

const DAY_SKY = 0xcfe3ee;
const NIGHT_SKY = 0x0d1526;
const SKY_RADIUS = 18;

// 풍력발전기를 세울 자리 — 실제 풍력단지가 있는 지역의 "대략적" 위치입니다(정확한 발전기 좌표 아님).
const TURBINE_SITES = [
  { name: "행원", lng: 126.8, lat: 33.555 },
  { name: "가시리", lng: 126.73, lat: 33.37 },
  { name: "신창", lng: 126.17, lat: 33.345 },
];

/** 하늘 방향(방위·높이) → 모델 안의 방향. 방위는 북 0 · 동 90, 동쪽이 +x · 북쪽이 -z. */
function skyDirection(bearing: number, elevation: number): THREE.Vector3 {
  const b = THREE.MathUtils.degToRad(bearing);
  const e = THREE.MathUtils.degToRad(elevation);
  return new THREE.Vector3(Math.sin(b) * Math.cos(e), Math.sin(e), -Math.cos(b) * Math.cos(e));
}

/** suncalc 의 방위(남 0, 서쪽이 +, 라디안) → 북 0 · 동 90 의 도. */
function suncalcBearing(azimuth: number): number {
  return (THREE.MathUtils.radToDeg(azimuth) + 180) % 360;
}

/** 풍력발전기 하나: 기둥 + 날개 셋. 날개 묶음(rotor)을 돌립니다. */
function makeTurbine(): { group: THREE.Group; rotor: THREE.Group } {
  const white = new THREE.MeshStandardMaterial({ color: 0xf4f6f6, roughness: 0.6 });
  const group = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.42, 8), white);
  pole.position.y = 0.21;
  const rotor = new THREE.Group();
  rotor.position.set(0, 0.42, 0.03);
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.2, 0.006), white);
    blade.position.y = 0.1;
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI * 2) / 3;
    arm.add(blade);
    rotor.add(arm);
  }
  rotor.add(new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), white));
  group.add(pole, rotor);
  return { group, rotor };
}

/**
 * 달 그림: 달 나이로 밝은 부분을 그립니다. 공 모양의 달에 햇빛이 비치는 방향을 위상으로 정하고,
 * 점 하나하나가 햇빛을 받는지 계산합니다. 위상 0.25(상현)는 오른쪽 반, 0.5(보름)는 전부, 0.75(하현)는 왼쪽 반이 밝습니다.
 */
function drawMoon(canvas: HTMLCanvasElement, phase: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const s = canvas.width;
  const image = ctx.createImageData(s, s);
  const angle = phase * Math.PI * 2;
  const light = { x: Math.sin(angle), z: -Math.cos(angle) }; // 보는 사람 쪽이 +z
  for (let py = 0; py < s; py++) {
    for (let px = 0; px < s; px++) {
      const u = (px + 0.5) / (s / 2) - 1;
      const v = (py + 0.5) / (s / 2) - 1;
      const rr = u * u + v * v;
      if (rr > 1) continue; // 달 바깥은 투명
      const z = Math.sqrt(1 - rr);
      const lit = u * light.x + z * light.z > 0;
      const i = (py * s + px) * 4;
      const [r, g, b] = lit ? [243, 239, 217] : [58, 66, 85];
      image.data.set([r, g, b, 255], i);
    }
  }
  ctx.putImageData(image, 0, 0);
}

type Props = {
  data: JejuNow | null;
  viewpoint: ViewpointId;
  className?: string;
  /** WebGL 을 쓸 수 없는 컴퓨터면 알려 줍니다(화면이 2D 로 바꿉니다). */
  onUnsupported?: () => void;
};

export default function JejuScene({ data, viewpoint, className = "", onUnsupported }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const dataRef = useRef<JejuNow | null>(data);
  const viewRef = useRef<ViewpointId>(viewpoint);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);
  useEffect(() => {
    viewRef.current = viewpoint;
  }, [viewpoint]);

  useEffect(() => {
    const holder = box.current;
    if (!holder) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      onUnsupported?.();
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(holder.clientWidth, holder.clientHeight);
    holder.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const skyColor = new THREE.Color(DAY_SKY);
    scene.background = skyColor;
    scene.fog = new THREE.Fog(DAY_SKY, 24, 44);

    const camera = new THREE.PerspectiveCamera(42, holder.clientWidth / holder.clientHeight, 0.05, 120);
    const pull = cameraPullBack(holder.clientWidth / holder.clientHeight);
    const start = VIEWPOINTS[viewRef.current];
    camera.position.set(...start.position).multiplyScalar(pull);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.target.set(...start.target);
    controls.minDistance = 1.2;
    controls.maxDistance = 30;
    controls.maxPolarAngle = Math.PI / 2.05;

    // 빛: 하늘빛 + 해. 해의 자리와 세기는 매 화면 지금 시각으로 다시 계산합니다.
    const skyLight = new THREE.HemisphereLight(0xffffff, 0x8f8a74, 1.4);
    const sunLight = new THREE.DirectionalLight(0xfff3d6, 2.2);
    scene.add(skyLight, sunLight);

    // 해(노란 공)와 달(달 나이로 그린 그림)
    const sunBall = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffd36b, fog: false }));
    const moonCanvas = document.createElement("canvas");
    moonCanvas.width = moonCanvas.height = 128;
    const moonTexture = new THREE.CanvasTexture(moonCanvas);
    const moonSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTexture, fog: false, transparent: true }));
    moonSprite.scale.set(1.3, 1.3, 1);
    let drawnMoonAge: number | null = null;
    scene.add(sunBall, moonSprite);

    // 별: 밤에만 보입니다.
    const starSpots: number[] = [];
    for (let i = 0; i < 600; i++) {
      const around = Math.random() * Math.PI * 2;
      const up = Math.random() * 1.45;
      starSpots.push(30 * Math.cos(up) * Math.cos(around), 30 * Math.sin(up), 30 * Math.cos(up) * Math.sin(around));
    }
    const starShape = new THREE.BufferGeometry();
    starShape.setAttribute("position", new THREE.Float32BufferAttribute(starSpots, 3));
    const starPaint = new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false });
    scene.add(new THREE.Points(starShape, starPaint));

    // 우주 집: 제주 하늘 위에 있을 때만 그 방향에 보입니다.
    const issMark = new THREE.Group();
    const issPaint = new THREE.MeshBasicMaterial({ color: 0xb8c4ff, fog: false });
    issMark.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.12), issPaint), new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), issPaint));
    issMark.visible = false;
    scene.add(issMark);

    const turbines: THREE.Group[] = [];
    let sea: THREE.Object3D | null = null;
    let seaBaseY = 0;
    let snowCap: THREE.Mesh | null = null;
    let cancelled = false;

    new GLTFLoader().load(MODEL_URL, (gltf) => {
      if (cancelled) return;
      scene.add(gltf.scene);
      // 모델의 구름은 실제 구름 데이터가 아니라서 숨깁니다(진짜 구름은 2단계 위성 사진으로).
      const clouds = gltf.scene.getObjectByName("clouds");
      if (clouds) clouds.visible = false;
      sea = gltf.scene.getObjectByName("sea") ?? null;
      seaBaseY = sea?.position.y ?? 0;
      const terrain = gltf.scene.getObjectByName("terrain");
      terrain?.traverse((part) => {
        if (part instanceof THREE.Mesh) (part.material as THREE.MeshStandardMaterial).flatShading = true;
      });
      // 땅 높이 찾기: 위에서 아래로 선을 쏩니다(수업 자료와 같은 방법).
      const down = new THREE.Raycaster();
      const groundAt = (x: number, z: number) => {
        down.set(new THREE.Vector3(x, 10, z), new THREE.Vector3(0, -1, 0));
        return terrain ? down.intersectObject(terrain, true)[0]?.point.y : undefined;
      };
      for (const site of TURBINE_SITES) {
        const { x, z } = lngLatToModel(site.lng, site.lat);
        const { group, rotor } = makeTurbine();
        group.position.set(x, groundAt(x, z) ?? 0.05, z);
        group.userData.rotor = rotor;
        scene.add(group);
        turbines.push(group);
      }
      // 한라산 꼭대기의 눈(영하일 때만 보임)
      const peak = lngLatToModel(JEJU.lng, JEJU.lat);
      const peakY = groundAt(peak.x, peak.z) ?? 1.2;
      snowCap = new THREE.Mesh(
        new THREE.ConeGeometry(0.42, 0.22, 24),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, transparent: true, opacity: 0.92 }),
      );
      snowCap.position.set(peak.x, peakY - 0.06, peak.z);
      snowCap.visible = false;
      scene.add(snowCap);
      setReady(true);
    });

    const onResize = () => {
      camera.aspect = holder.clientWidth / holder.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(holder.clientWidth, holder.clientHeight);
    };
    const resizer = new ResizeObserver(onResize);
    resizer.observe(holder);

    // 시점 바꾸기: 고른 시점으로 카메라를 부드럽게 옮깁니다. 옮기는 중이 아니면 손으로 돌릴 수 있습니다.
    let shownView = viewRef.current;
    let flying = 0; // 1 → 0 으로 줄어들며 날아갑니다
    const flyFrom = { pos: new THREE.Vector3(), target: new THREE.Vector3() };

    const clock = new THREE.Clock();
    const lastSky = { at: -10 };
    let dayness = 1;
    renderer.setAnimationLoop(() => {
      const step = clock.getDelta();
      const t = clock.elapsedTime;
      const now = dataRef.current;

      // 시점
      if (viewRef.current !== shownView) {
        shownView = viewRef.current;
        flying = 1;
        flyFrom.pos.copy(camera.position);
        flyFrom.target.copy(controls.target);
      }
      if (flying > 0) {
        flying = Math.max(0, flying - step / 1.4);
        const k = 1 - flying * flying; // 끝에서 천천히
        const goal = VIEWPOINTS[shownView];
        const pullNow = cameraPullBack(camera.aspect);
        camera.position.lerpVectors(flyFrom.pos, new THREE.Vector3(...goal.position).multiplyScalar(pullNow), k);
        controls.target.lerpVectors(flyFrom.target, new THREE.Vector3(...goal.target), k);
      }

      // 해 · 달 · 별 (1초에 한 번만 다시 계산 — 매 화면 계산할 필요는 없습니다)
      if (t - lastSky.at > 1) {
        lastSky.at = t;
        const date = new Date();
        const sunPos = SunCalc.getPosition(date, JEJU.lat, JEJU.lng);
        const sunDir = skyDirection(suncalcBearing(sunPos.azimuth), THREE.MathUtils.radToDeg(sunPos.altitude));
        sunBall.position.copy(sunDir).multiplyScalar(SKY_RADIUS);
        sunBall.visible = sunPos.altitude > -0.05;
        sunLight.position.copy(sunDir).multiplyScalar(10);
        dayness = daynessFromSun(THREE.MathUtils.radToDeg(sunPos.altitude));

        const moonPos = SunCalc.getMoonPosition(date, JEJU.lat, JEJU.lng);
        moonSprite.position.copy(skyDirection(suncalcBearing(moonPos.azimuth), THREE.MathUtils.radToDeg(moonPos.altitude))).multiplyScalar(SKY_RADIUS - 1);
        const age = now?.layers.sky?.moon_age ?? null;
        // 달 모양은 천문연구원 달 나이로만 그립니다. 데이터가 없으면 달을 그리지 않습니다.
        moonSprite.visible = age != null && moonPos.altitude > 0;
        if (age != null && age !== drawnMoonAge) {
          drawMoon(moonCanvas, moonPhase(age));
          moonTexture.needsUpdate = true;
          drawnMoonAge = age;
        }

        // 우주 집
        const iss = now?.layers.space?.iss;
        issMark.visible = !!iss && issAboveJeju(iss);
        if (iss && issMark.visible) {
          const dir = skyDirection(bearingDeg(JEJU, { lat: iss.lat, lng: iss.lon }), issElevationDeg(iss));
          issMark.position.copy(dir).multiplyScalar(SKY_RADIUS - 2);
          issMark.lookAt(0, 0, 0);
        }
      }
      skyColor.setHex(DAY_SKY).lerp(new THREE.Color(NIGHT_SKY), 1 - dayness);
      (scene.fog as THREE.Fog).color.copy(skyColor);
      skyLight.intensity = 0.35 + 1.05 * dayness;
      sunLight.intensity = 2.2 * dayness;
      starPaint.opacity = 1 - dayness;

      // 풍차: 제주시 풍속
      const spin = windToSpin(now?.layers.coast?.wind ?? null);
      turbines.forEach((turbine) => ((turbine.userData.rotor as THREE.Group).rotation.z -= spin * step));

      // 바다: 제주항 실측 조위
      if (sea) {
        const goal = seaBaseY + tideToSeaY(now?.layers.sea?.tide_cm ?? null);
        sea.position.y += (goal - sea.position.y) * Math.min(1, step * 2);
      }
      // 한라산 눈
      if (snowCap) snowCap.visible = hasSnow(now?.layers.hallasan?.temp ?? null);

      controls.update();
      renderer.render(scene, camera);
    });

    return () => {
      cancelled = true;
      renderer.setAnimationLoop(null);
      resizer.disconnect();
      controls.dispose();
      scene.traverse((part) => {
        if (part instanceof THREE.Mesh) {
          part.geometry.dispose();
          (Array.isArray(part.material) ? part.material : [part.material]).forEach((m) => m.dispose());
        }
      });
      starShape.dispose();
      starPaint.dispose();
      moonTexture.dispose();
      renderer.dispose();
      holder.removeChild(renderer.domElement);
    };
  }, [onUnsupported]);

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <div ref={box} className="h-full w-full touch-none" aria-label="지금의 제주 3D 장면" />
      {!ready && (
        <p role="status" className="absolute inset-0 flex items-center justify-center text-sm text-muted">
          제주섬을 불러오는 중이에요...
        </p>
      )}
    </div>
  );
}
