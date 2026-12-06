"use client";

// 살아 숨 쉬는 3D 제주 (고화질). 실제 데이터가 움직임이 됩니다.
//   땅 = 실제 높이 자료(약 30m 칸, 바닷속 깊이 포함, 높이 2.5배) · 하늘 = 지금 해 위치로 계산한 대기 산란(Preetham)
//   바다 = 하늘과 해를 비추는 물, 높이 = 제주항 실측 조위(과장) · 풍차 속도 = 제주시 풍속
//   달 모양 = 천문연구원 달 나이 · 한라산 눈 = 한라산 칸 기온이 영하일 때 · 우주 집 = 제주 하늘 위에 있을 때만
// 데이터가 없으면 지어내지 않고 멈추거나 기본 모습으로 둡니다. 구름 데이터가 없어서 하늘 구름은 끕니다.
// 시간 이동(time): 해·달은 그 시각으로 계산, 바다는 조위 예측표, 바람·구름은 기상청 예보가 있는 시각만 (lib/timeline.ts)
// 데이터 겹(layer): 바람 화살표 · 높이별 기온 색. 땅을 누르면 그곳 높이와 어림 기온을 알려 줍니다.
// 계산은 lib/scene.ts · lib/terrain.ts (테스트 있음). 브라우저에서만 동작하므로 JejuSceneView 로 불러옵니다.
import { useEffect, useRef, useState } from "react";
import SunCalc from "suncalc";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Sky } from "three/examples/jsm/objects/Sky.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { HorizontalTiltShiftShader } from "three/examples/jsm/shaders/HorizontalTiltShiftShader.js";
import { HueSaturationShader } from "three/examples/jsm/shaders/HueSaturationShader.js";
import { VerticalTiltShiftShader } from "three/examples/jsm/shaders/VerticalTiltShiftShader.js";
import { VignetteShader } from "three/examples/jsm/shaders/VignetteShader.js";
import { cameraPullBack, lngLatToModel, SIZE_X, SIZE_Z } from "@/lib/jejuModel";
import { placeById } from "@/lib/places";
import type { JejuNow, SeaStation } from "@/lib/now";
import { seaStations, seaTempColor } from "@/lib/seatemp";
import { ENERGY_SITES } from "@/lib/energy";
import { flowPath, HALLA_TOP, SPRING_SPOTS, waterFlow } from "@/lib/water";
import {
  bearingDeg,
  cloudAmount,
  cloudDrift,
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
import { sceneStateAt, tempAtHeight, tempColor, windArrow, type LayerId } from "@/lib/timeline";
import { zoneOf, type Zone } from "@/lib/zones";
import {
  hash2,
  heightAt,
  metersToY,
  seaColor,
  seaDistance,
  seaFloorMeters,
  SATELLITE_URL,
  TERRAIN_BIN_URL,
  TERRAIN_META_URL,
  terrainColor,
  type HeightGrid,
} from "@/lib/terrain";

export type Quality = "high" | "low";

const SKY_RADIUS = 20;

// 풍력발전기를 세울 자리 — 실제 풍력단지가 있는 지역의 "대략적" 위치입니다(정확한 발전기 좌표 아님).
const TURBINE_SITES = [
  { name: "행원", lng: 126.795, lat: 33.556, count: 4, along: 0.8 },
  { name: "가시리", lng: 126.735, lat: 33.37, count: 4, along: 0.2 },
  { name: "신창", lng: 126.17, lat: 33.345, count: 4, along: 1.4 },
  { name: "김녕", lng: 126.75, lat: 33.555, count: 3, along: 0.5 },
  { name: "동복", lng: 126.705, lat: 33.55, count: 3, along: 0.5 },
  { name: "탐라 해상", lng: 126.19, lat: 33.36, count: 4, along: 0.9 }, // 바다 위(두모 · 금등 앞바다, 대략)
];

/** 하늘 방향(방위·높이, 도) → 모델 안의 단위 방향. 방위는 북 0 · 동 90, 동쪽이 +x · 북쪽이 -z. */
function skyDirection(bearing: number, elevation: number): THREE.Vector3 {
  const b = THREE.MathUtils.degToRad(bearing);
  const e = THREE.MathUtils.degToRad(elevation);
  return new THREE.Vector3(Math.sin(b) * Math.cos(e), Math.sin(e), -Math.cos(b) * Math.cos(e));
}

/** suncalc 의 방위(남 0, 서쪽이 +, 라디안) → 북 0 · 동 90 의 도. */
function suncalcBearing(azimuth: number): number {
  return (THREE.MathUtils.radToDeg(azimuth) + 180) % 360;
}

/** 물결 무늬(노멀 맵)를 그림 파일 없이 만듭니다. 사인파를 겹쳐 만들어 이음매 없이 반복됩니다. */
function makeWaterNormals(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(size, size);
  const waves = [
    [3, 1, 0.9, 0.0], [1, 4, 0.7, 1.3], [5, -2, 0.45, 2.1], [-4, 3, 0.4, 0.7], [7, 5, 0.25, 4.0], [-9, 6, 0.2, 2.9], [11, -7, 0.12, 5.2],
  ];
  const height = (x: number, y: number) =>
    waves.reduce((sum, [kx, ky, amp, ph]) => sum + amp * Math.sin(((kx * x + ky * y) / size) * Math.PI * 2 + ph), 0);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = height(x + 1, y) - height(x - 1, y);
      const dy = height(x, y + 1) - height(x, y - 1);
      const n = new THREE.Vector3(-dx * 2.2, -dy * 2.2, 1).normalize();
      image.data.set([(n.x * 0.5 + 0.5) * 255, (n.y * 0.5 + 0.5) * 255, (n.z * 0.5 + 0.5) * 255, 255], (y * size + x) * 4);
    }
  }
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/** 달 그림: 달 나이로 밝은 부분을 그립니다(공 모양 달에 햇빛이 비치는 방향 = 위상). */
function drawMoon(canvas: HTMLCanvasElement, phase: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const s = canvas.width;
  const image = ctx.createImageData(s, s);
  const angle = phase * Math.PI * 2;
  const light = { x: Math.sin(angle), z: -Math.cos(angle) };
  for (let py = 0; py < s; py++) {
    for (let px = 0; px < s; px++) {
      const u = (px + 0.5) / (s / 2) - 1;
      const v = (py + 0.5) / (s / 2) - 1;
      const rr = u * u + v * v;
      if (rr > 1) continue;
      const z = Math.sqrt(1 - rr);
      const d = u * light.x + z * light.z;
      const lit = Math.min(1, Math.max(0, d * 6 + 0.5)); // 경계를 살짝 부드럽게
      const crater = 0.88 + 0.12 * Math.sin(u * 13) * Math.cos(v * 11); // 얕은 무늬
      const c = (40 + 205 * lit) * crater;
      image.data.set([c, c * 0.98, c * 0.9, 255], (py * s + px) * 4);
    }
  }
  ctx.putImageData(image, 0, 0);
}

/** 빛나는 점(별 · 우주 집)에 쓰는 동그란 그림. */
function makeGlow(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.25, "rgba(220,230,255,0.8)");
  g.addColorStop(1, "rgba(200,215,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

/** 풍력발전기: 가늘어지는 기둥 + 몸통 + 둥근 코 + 비행기 날개처럼 생긴 날개 셋. 실제 비율보다 크게 보이게 키웁니다. */
/** 바다 수온 겹: 관측소마다 바다 위 빛나는 원판 + "서귀포 18.2℃" 이름표. 값이 없는 곳은 회색 "—". */
/** 에너지 겹: 풍력 발전 시설 자리(대략)에 ⚡ 이름표. */
function buildEnergyMarks(): THREE.Group {
  const group = new THREE.Group();
  for (const site of ENERGY_SITES) {
    const { x, z } = lngLatToModel(site.lng, site.lat);
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(0.22, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: site.sea ? 0x3b9ad9 : 0xf5b400, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, fog: false }),
    );
    disc.position.set(x, 0.02, z);
    group.add(disc);
    if (site.noLabel) continue;
    const canvas = document.createElement("canvas");
    canvas.width = 440;
    canvas.height = 72;
    const g = canvas.getContext("2d")!;
    g.fillStyle = "rgba(255,255,255,0.92)";
    g.beginPath();
    g.roundRect(4, 4, 432, 64, 32);
    g.fill();
    g.fillStyle = "#192024";
    g.font = "bold 30px sans-serif";
    g.fillText(`⚡ ${site.name}`, 22, 48);
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), depthTest: false, transparent: true, toneMapped: false, fog: false, sizeAttenuation: false }));
    label.scale.set(0.2, 0.033, 1); // 화면 크기 기준(가까워도 커지지 않게)
    label.position.set(x, 0.75, z);
    label.renderOrder = 10;
    group.add(label);
  }
  return group;
}

/** 물 겹 이름표(화면 크기 기준). */
function waterLabel(text: string, x: number, y: number, z: number): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 560;
  canvas.height = 72;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "rgba(255,255,255,0.92)";
  g.beginPath();
  g.roundRect(4, 4, 552, 64, 32);
  g.fill();
  g.fillStyle = "#0f5f73";
  g.font = "bold 30px sans-serif";
  g.fillText(text, 22, 48);
  const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), depthTest: false, transparent: true, toneMapped: false, fog: false, sizeAttenuation: false }));
  label.scale.set(0.25, 0.033, 1);
  label.position.set(x, y, z);
  label.renderOrder = 10;
  return label;
}

/** 물 겹: 한라산 → 땅속 물길(점선) → 해안 용천수(퍼지는 고리). 물방울은 땅 아래로 비쳐 보이게 그려요. 움직임은 userData.update. */
function buildWaterMarks(grid: HeightGrid, drops: number): THREE.Group {
  const group = new THREE.Group();
  const lineMat = new THREE.LineDashedMaterial({ color: 0x3fb6d6, dashSize: 0.08, gapSize: 0.06, transparent: true, opacity: 0.7, depthTest: false, toneMapped: false, fog: false });
  const dropGeo = new THREE.SphereGeometry(0.045, 12, 8);
  const dropMat = new THREE.MeshBasicMaterial({ color: 0x1f9fd0, transparent: true, opacity: 0.95, depthTest: false, toneMapped: false, fog: false });
  const paths: THREE.Vector3[][] = [];
  const rings: THREE.Mesh[] = [];
  const dropMeshes: { mesh: THREE.Mesh; path: number; phase: number }[] = [];
  SPRING_SPOTS.forEach((spot, i) => {
    // 땅 표면보다 조금 아래(땅속)로 이어진 물길
    const pts = flowPath(spot).map((p) => {
      const { x, z } = lngLatToModel(p.lng, p.lat);
      return new THREE.Vector3(x, Math.max(0.01, metersToY(Math.max(0, heightAt(grid, p.lng, p.lat))) * 0.85), z);
    });
    paths.push(pts);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat);
    line.computeLineDistances();
    line.renderOrder = 8;
    group.add(line);
    const end = pts[pts.length - 1];
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.06, 0.1, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x3fb6d6, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide }),
    );
    ring.position.set(end.x, 0.03, end.z);
    rings.push(ring);
    group.add(ring);
    for (let k = 0; k < drops; k++) {
      const mesh = new THREE.Mesh(dropGeo, dropMat);
      mesh.renderOrder = 9;
      dropMeshes.push({ mesh, path: i, phase: (k / drops + i * 0.13) % 1 });
      group.add(mesh);
    }
  });
  const top = lngLatToModel(HALLA_TOP.lng, HALLA_TOP.lat);
  group.add(waterLabel("☔ 한라산에 내린 비", top.x, metersToY(1950) + 0.45, top.z));
  const north = paths[0][paths[0].length - 1];
  group.add(waterLabel("💧 바닷가에서 솟는 용천수", north.x, 0.55, north.z));
  let f = 0;
  group.userData.update = (step: number, speed: number) => {
    f += step * speed;
    for (const d of dropMeshes) {
      const pts = paths[d.path];
      const u = (f + d.phase) % 1;
      const s = u * (pts.length - 1);
      const a = pts[Math.floor(s)];
      const b = pts[Math.min(pts.length - 1, Math.floor(s) + 1)];
      d.mesh.position.lerpVectors(a, b, s - Math.floor(s));
    }
    const pulse = (f * 4) % 1;
    for (const r of rings) {
      r.scale.setScalar(1 + pulse * 1.5);
      (r.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - pulse);
    }
  };
  return group;
}

function buildSeaTempMarks(stations: SeaStation[]): THREE.Group {
  const group = new THREE.Group();
  const temps = stations.map((s) => s.water_temp).filter((t): t is number => t != null);
  const lo = Math.min(...temps);
  const hi = Math.max(...temps);
  for (const st of stations) {
    const { x, z } = lngLatToModel(st.lon, st.lat);
    const rgb = st.water_temp != null ? seaTempColor(st.water_temp, lo, hi) : [0.6, 0.6, 0.6];
    const color = new THREE.Color().setRGB(rgb[0], rgb[1], rgb[2]);
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(0.32, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, fog: false }),
    );
    disc.position.set(x, 0.012, z);
    group.add(disc);
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 96;
    const g = canvas.getContext("2d")!;
    g.fillStyle = "rgba(255,255,255,0.92)";
    g.beginPath();
    g.roundRect(4, 4, 248, 88, 40);
    g.fill();
    g.fillStyle = `#${color.getHexString()}`;
    g.beginPath();
    g.arc(46, 48, 24, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#192024";
    g.font = "bold 30px sans-serif";
    g.fillText(st.name, 82, 42);
    g.font = "bold 28px sans-serif";
    g.fillText(st.water_temp != null ? `${st.water_temp.toFixed(1)}℃` : "—", 82, 78);
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), depthTest: false, transparent: true, toneMapped: false, fog: false }));
    label.scale.set(1.5, 0.56, 1);
    label.position.set(x, 0.5, z);
    label.renderOrder = 10;
    group.add(label);
  }
  return group;
}

function makeTurbine(): { group: THREE.Group; rotor: THREE.Group } {
  const paint = new THREE.MeshStandardMaterial({ color: 0xf2f4f5, roughness: 0.45, metalness: 0.1 });
  const group = new THREE.Group();
  const towerHeight = 0.12;
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0045, towerHeight, 12), paint);
  tower.position.y = towerHeight / 2;
  const nacelle = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.006, 0.014), paint);
  nacelle.position.set(0, towerHeight, -0.002);
  const rotor = new THREE.Group();
  rotor.position.set(0, towerHeight, 0.0065);
  const hub = new THREE.Mesh(new THREE.ConeGeometry(0.0032, 0.007, 12), paint);
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);
  // 날개 단면: 뿌리는 넓고 끝은 가는 모양
  const shape = new THREE.Shape();
  shape.moveTo(-0.0012, 0);
  shape.quadraticCurveTo(-0.0026, 0.012, -0.0007, 0.055);
  shape.lineTo(0.0004, 0.055);
  shape.quadraticCurveTo(0.0016, 0.02, 0.0012, 0);
  shape.lineTo(-0.0012, 0);
  const bladeGeometry = new THREE.ExtrudeGeometry(shape, { depth: 0.0006, bevelEnabled: false });
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(bladeGeometry, paint);
    blade.castShadow = true;
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI * 2) / 3;
    arm.add(blade);
    rotor.add(arm);
  }
  for (const part of [tower, nacelle, hub]) part.castShadow = true;
  group.add(tower, nacelle, rotor);
  return { group, rotor };
}

/**
 * 구름: 위성 사진에서 보는 것처럼 얇게 퍼진 구름층. 그림(스프라이트) 대신 잡음(fbm)으로 모양을 만들어
 * 하늘 상태(구름 양)만큼 덮고, 실제 바람 방향으로 흘립니다. 한라산 꼭대기는 구름 위로 솟아 보일 수 있어요.
 * 실제 구름은 약 1~2km — 높이를 2.5배 키운 모델에서는 한라산 허리~어깨쯤입니다.
 */
const CLOUD_LAYERS = [
  { y: 0.36, scale: 2.6, seed: 0, alpha: 0.75 },
  { y: 0.46, scale: 1.7, seed: 7.3, alpha: 0.55 },
];

function buildClouds(): { group: THREE.Group; uniforms: { cover: { value: number }; shade: { value: number }; offset: { value: THREE.Vector2 } } } {
  const uniforms = { cover: { value: 0 }, shade: { value: 1 }, offset: { value: new THREE.Vector2() } };
  const group = new THREE.Group();
  for (const layer of CLOUD_LAYERS) {
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { ...uniforms, scale: { value: layer.scale }, seed: { value: layer.seed }, alpha: { value: layer.alpha } },
      vertexShader: `varying vec3 vWorld;
        void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float cover; uniform float shade; uniform vec2 offset; uniform float scale; uniform float seed; uniform float alpha;
        varying vec3 vWorld;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }
        float fbm(vec2 p) { float v = 0.0; float a = 0.5; for (int i = 0; i < 6; i++) { v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return v; }
        void main() {
          vec2 p = (vWorld.xz + offset) / scale + seed;
          float n = fbm(p + 0.6 * vec2(fbm(p + 3.1), fbm(p + 5.7)));
          float d = smoothstep(1.0 - cover, 1.0 - cover + 0.32, n);
          float fade = 1.0 - smoothstep(7.0, 16.0, distance(vWorld, cameraPosition));
          vec3 col = mix(vec3(0.72, 0.75, 0.8), vec3(1.0), smoothstep(0.4, 0.95, n)) * shade;
          gl_FragColor = vec4(col, d * alpha * fade);
          if (gl_FragColor.a < 0.01) discard;
        }`,
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), material);
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = layer.y;
    plane.renderOrder = 2;
    group.add(plane);
  }
  return { group, uniforms };
}

/** 실제 높이 자료로 땅을 만듭니다. 색은 높이 · 경사 · 칸 흔들림으로 정점마다 칠합니다. */
/**
 * 땅 재질: 위성 사진(실제) 70% + 높이로 칠한 색(그림) 30% 를 섞어 "실제와 그림 사이" 느낌을 냅니다.
 * 사진은 어두워서 그늘을 들어 올리고 채도를 올립니다. 눈 · 높이별 기온처럼 데이터로 칠한 색은 사진보다 앞에 보입니다(satMix 0).
 */
function makeLandMaterial(satellite: THREE.Texture | null, satMix: { value: number }): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, map: satellite });
  if (!satellite) return material;
  // 셰이더 안에는 영어만 둡니다(일부 그래픽 드라이버가 한글 주석을 못 읽음).
  // 순서: 사진의 그늘 들어 올리기(pow) → 채도 → 대비를 부드럽게 → 칠한 색과 섞기(눈처럼 밝은 칠은 살림)
  material.onBeforeCompile = (shader) => {
    shader.uniforms.satMix = satMix;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float land;\nvarying float vLand;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLand = land;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float satMix;\nvarying float vLand;")
      .replace(
        "#include <map_fragment>",
        `vec3 painted = vColor.rgb;
        vec3 photo = texture2D(map, vMapUv).rgb;
        photo = pow(photo, vec3(0.62)) * 1.2;
        float l = dot(photo, vec3(0.299, 0.587, 0.114));
        photo = mix(vec3(l), photo, 1.35);
        photo = mix(photo, smoothstep(0.0, 1.0, photo), 0.5);
        float bright = dot(painted, vec3(0.299, 0.587, 0.114));
        float w = 0.7 * satMix * vLand * (1.0 - smoothstep(0.6, 0.85, bright));
        diffuseColor.rgb *= mix(painted, photo, w);`,
      )
      .replace("#include <color_fragment>", "");
  };
  return material;
}

function buildTerrain(grid: HeightGrid, sea: Uint8Array, snow: boolean, satellite: THREE.Texture | null, satMix: { value: number }): THREE.Mesh {
  const { cols, rows, heights } = grid;
  const geometry = new THREE.PlaneGeometry(SIZE_X, SIZE_Z, cols - 1, rows - 1);
  geometry.rotateX(-Math.PI / 2); // 첫 줄(북쪽)이 -z 쪽으로
  const position = geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < position.count; i++) {
    // 바다 칸은 자료에 깊이가 없어서(0m) 해안에서 멀수록 조금씩 낮춥니다(표현용, 실제 수심 아님).
    const meters = heights[i] > 0 ? heights[i] : seaFloorMeters(sea[i]);
    position.setY(i, metersToY(meters));
  }
  geometry.computeVertexNormals();
  paintTerrain(geometry, grid, sea, snow);
  const land = new Float32Array(position.count);
  for (let i = 0; i < position.count; i++) land[i] = grid.heights[i] > 0 ? 1 : 0;
  geometry.setAttribute("land", new THREE.BufferAttribute(land, 1));
  const material = makeLandMaterial(satellite, satMix);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}

/** 해안 파도 거품: 땅 바로 바깥 바다 칸에 흰 띠(투명도로 부드럽게). 바다 높이(조위)를 따라 움직입니다. */
function buildFoam(grid: HeightGrid, sea: Uint8Array): THREE.Mesh {
  const geometry = new THREE.PlaneGeometry(SIZE_X, SIZE_Z, grid.cols - 1, grid.rows - 1);
  geometry.rotateX(-Math.PI / 2);
  const count = geometry.attributes.position.count;
  const colors = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const d = grid.heights[i] > 0 ? 0 : sea[i];
    colors.set([1, 1, 1, d === 1 ? 0.75 : d === 2 ? 0.25 : 0], i * 4);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 4));
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, opacity: 0.65 }));
}

/**
 * 숲: 한라산 숲이 있는 높이(약 600~1,500m)에만 나무를 세웁니다. 나무 하나하나는 실제 자리가 아니라
 * "그 높이에 숲이 있다"는 것을 보여 주는 표현입니다. 많은 나무를 한 번에 그리는 방법(InstancedMesh)을 씁니다.
 */
function buildForest(grid: HeightGrid, count: number): THREE.InstancedMesh {
  const { cols, rows, heights } = grid;
  const geometry = new THREE.ConeGeometry(0.0045, 0.012, 6);
  geometry.translate(0, 0.006, 0); // 밑동이 땅에 닿게
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true });
  const forest = new THREE.InstancedMesh(geometry, material, count);
  const matrix = new THREE.Matrix4();
  const shade = new THREE.Color();
  let placed = 0;
  for (let tries = 0; placed < count && tries < count * 40; tries++) {
    const col = hash2(tries, 1.7) * (cols - 1);
    const row = hash2(tries, 9.3) * (rows - 1);
    const meters = heights[Math.round(row) * cols + Math.round(col)];
    if (meters < 600 || meters > 1500) continue;
    // 숲 가장자리는 듬성듬성하게
    const edge = Math.min((meters - 600) / 150, (1500 - meters) / 150, 1);
    if (hash2(tries, 4.1) > edge) continue;
    const x = (col / (cols - 1) - 0.5) * SIZE_X;
    const z = (row / (rows - 1) - 0.5) * SIZE_Z;
    const scale = 0.7 + hash2(tries, 6.6) * 0.7;
    matrix.makeScale(scale, scale * (0.9 + hash2(tries, 2.2) * 0.5), scale);
    matrix.setPosition(x, metersToY(meters) - 0.001, z);
    forest.setMatrixAt(placed, matrix);
    forest.setColorAt(placed, shade.setHSL(0.29 + hash2(tries, 3.3) * 0.06, 0.38, 0.14 + hash2(tries, 5.5) * 0.07));
    placed++;
  }
  forest.count = placed;
  forest.castShadow = true;
  forest.receiveShadow = true;
  return forest;
}

/** 높이 → 어림 기온(℃). 높이별 기온 겹일 때만 있습니다. */
type TempOfHeight = ((meters: number) => number | null) | null;

function paintTerrain(geometry: THREE.BufferGeometry, grid: HeightGrid, sea: Uint8Array, snow: boolean, tempOf: TempOfHeight = null) {
  const { cols, heights } = grid;
  const normal = geometry.attributes.normal as THREE.BufferAttribute;
  const colors = new Float32Array(normal.count * 3);
  const color = new THREE.Color();
  for (let i = 0; i < normal.count; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const slope = Math.min(1, (1 - normal.getY(i)) * 6); // 노멀이 누울수록 가파름
    // 밭 조각: 2×2 칸(약 150m) 묶음마다 같은 흔들림 → 조각보처럼
    const noise = hash2(Math.floor(col / 2), Math.floor(row / 2));
    const t = heights[i] > 0 && tempOf ? tempOf(heights[i]) : null;
    const [r, g, b] =
      t != null
        ? tempColor(t).map((c) => c * (0.88 + 0.12 * noise) * (1 - slope * 0.25)) // 기온 색 + 살짝 그늘(지형이 보이게)
        : heights[i] > 0
          ? terrainColor(heights[i], slope, noise, snow)
          : seaColor(sea[i]);
    // 색표는 눈에 보이는 색(sRGB)으로 적었으니, 빛 계산용(선형)으로 바꿔 넣습니다. 안 바꾸면 허옇게 바랩니다.
    color.setRGB(r, g, b, THREE.SRGBColorSpace);
    colors.set([color.r, color.g, color.b], i * 3);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
}

type Props = {
  data: JejuNow | null;
  viewpoint: ViewpointId;
  quality: Quality;
  className?: string;
  /** WebGL 을 쓸 수 없는 컴퓨터면 알려 줍니다(화면이 2D 로 바꿉니다). */
  onUnsupported?: () => void;
  /** 시간 이동: 고른 시각. 없으면 지금. */
  time?: Date | null;
  /** 데이터 겹 */
  layer?: LayerId;
  /** 구름 레이어 표시 여부 */
  cloudsVisible?: boolean;
  /** 누른 곳: 높이(m) · 어림 기온 · 구역(바다 · 땅 · 한라산 꼭대기). 하늘처럼 아무것도 안 누르면 null.
   *  누르면 장면이 그 구역 시점으로 부드럽게 날아가요(바다 · 한라산은 그 시점, 땅은 누른 자리). */
  onPick?: (info: { meters: number; temp: number | null; zone: Zone } | null) => void;
  /** 시점 단추를 누를 때마다 바꿔 주면, 같은 시점이어도 다시 날아가요(누르기로 다른 곳에 가 있을 때 돌아오기). */
  viewKey?: number;
  /** 장소로 날아가기(lib/places.ts). 고르면 그 자리로 날아가 핀을 꽂고 천천히 돕니다. */
  place?: string | null;
  onCameraSnapshot?: (snapshot: CameraSnapshot) => void;
  restoreCamera?: CameraSnapshot | null;
  onRestoreComplete?: () => void;
};

export type CameraSnapshot = {
  position: [number, number, number];
  target: [number, number, number];
  zoom: number;
  viewpoint: ViewpointId;
};

export default function JejuScene({ data, viewpoint, quality, className = "", onUnsupported, time = null, layer = "base", cloudsVisible = true, onPick, place = null, viewKey = 0, onCameraSnapshot, restoreCamera = null, onRestoreComplete }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const dataRef = useRef<JejuNow | null>(data);
  const viewRef = useRef<ViewpointId>(viewpoint);
  const placeRef = useRef<string | null>(place);
  const timeRef = useRef<Date | null>(time);
  const layerRef = useRef<LayerId>(layer);
  const cloudsVisibleRef = useRef(cloudsVisible);
  const pickRef = useRef(onPick);
  const viewKeyRef = useRef(viewKey);
  const snapshotRef = useRef(onCameraSnapshot);
  const restoreCameraRef = useRef<CameraSnapshot | null>(restoreCamera);
  const restoreCompleteRef = useRef(onRestoreComplete);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    dataRef.current = data;
  }, [data]);
  useEffect(() => {
    viewRef.current = viewpoint;
  }, [viewpoint]);
  useEffect(() => {
    viewKeyRef.current = viewKey;
  }, [viewKey]);
  useEffect(() => { snapshotRef.current = onCameraSnapshot; }, [onCameraSnapshot]);
  useEffect(() => { restoreCameraRef.current = restoreCamera; }, [restoreCamera]);
  useEffect(() => { restoreCompleteRef.current = onRestoreComplete; }, [onRestoreComplete]);
  useEffect(() => {
    placeRef.current = place;
  }, [place]);
  useEffect(() => {
    timeRef.current = time;
  }, [time]);
  useEffect(() => {
    layerRef.current = layer;
  }, [layer]);
  useEffect(() => {
    cloudsVisibleRef.current = cloudsVisible;
  }, [cloudsVisible]);
  useEffect(() => {
    pickRef.current = onPick;
  }, [onPick]);

  useEffect(() => {
    const holder = box.current;
    if (!holder) return;
    const high = quality === "high";

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch {
      onUnsupported?.();
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, high ? 2 : 1));
    // Flutter의 화면 밖 웹뷰는 높이가 0일 수 있어 최소 크기로 준비합니다.
    const width = Math.max(1, holder.clientWidth);
    const height = Math.max(1, holder.clientHeight);
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping; // 영화처럼 밝은 곳과 어두운 곳을 자연스럽게
    renderer.toneMappingExposure = 0.55;
    renderer.shadowMap.enabled = high;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    holder.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const fog = new THREE.Fog(0xbfd3e0, 9, 34); // 멀리 있는 것은 공기 색으로 흐려집니다
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.01, 400);
    const start = VIEWPOINTS[viewRef.current];
    camera.position.set(...start.position).multiplyScalar(cameraPullBack(width / height));

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.target.set(...start.target);
    controls.minDistance = 0.25;
    controls.maxDistance = 22;
    controls.maxPolarAngle = Math.PI / 2.02;

    // ---- 하늘: 지금 해 위치로 계산한 대기 산란. 구름 데이터가 없어서 하늘 구름은 끕니다 ----
    const sky = new Sky();
    sky.scale.setScalar(300);
    const skyUniforms = sky.material.uniforms;
    skyUniforms.turbidity.value = 4;
    skyUniforms.rayleigh.value = 1.6;
    skyUniforms.mieCoefficient.value = 0.004;
    skyUniforms.mieDirectionalG.value = 0.82;
    if (skyUniforms.cloudCoverage) skyUniforms.cloudCoverage.value = 0;
    scene.add(sky);

    // 하늘로 주변 빛(환경광)을 만들어 땅과 물이 하늘빛을 받게 합니다. 해가 움직이면 가끔 다시 만듭니다.
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    const envSky = new Sky();
    envSky.scale.setScalar(300);
    Object.assign(envSky.material.uniforms.turbidity, { value: 4 });
    envSky.material.uniforms.rayleigh.value = 1.6;
    if (envSky.material.uniforms.cloudCoverage) envSky.material.uniforms.cloudCoverage.value = 0;
    envSky.material.uniforms.showSunDisc.value = 0;
    envScene.add(envSky);
    let envTarget: THREE.WebGLRenderTarget | null = null;

    const sunLight = new THREE.DirectionalLight(0xfff1dc, 3);
    sunLight.castShadow = high;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.left = -6;
    sunLight.shadow.camera.right = 6;
    sunLight.shadow.camera.top = 4.5;
    sunLight.shadow.camera.bottom = -4.5;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 40;
    sunLight.shadow.bias = -0.0004;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight, sunLight.target);
    const moonLight = new THREE.DirectionalLight(0x9fb4ff, 0); // 밤의 푸른 달빛
    scene.add(moonLight);
    const fillLight = new THREE.HemisphereLight(0xb9d4ee, 0x4a4032, 0.6);
    scene.add(fillLight);

    // ---- 바다: 하늘을 비추고, 해안의 얕은 바닷속이 살짝 비치는 물 ----
    // 물결 무늬 두 장을 서로 다른 방향으로 흘려 겹치면 반복 무늬가 덜 보입니다.
    const waterNormals = makeWaterNormals();
    waterNormals.repeat.set(90, 90);
    const waterNormals2 = waterNormals.clone();
    waterNormals2.repeat.set(57, 57);
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.MeshPhysicalMaterial({
        color: 0x1b6f8c,
        roughness: 0.08,
        metalness: 0,
        transparent: true,
        opacity: 0.62, // 해안 가까운 얕은 바닷속(옥빛)이 비쳐 보이게
        normalMap: waterNormals,
        normalScale: new THREE.Vector2(0.35, 0.35),
        clearcoat: 1,
        clearcoatRoughness: 0.12,
        clearcoatNormalMap: waterNormals2,
        clearcoatNormalScale: new THREE.Vector2(0.25, 0.25),
        envMapIntensity: 0.18, // 대기 산란 하늘은 매우 밝아서 조금만 비춥니다
      }),
    );
    water.rotation.x = -Math.PI / 2;
    // 지형 자료 밖의 먼 바닷속: 물이 반투명이라 아래가 비어 있으면 하늘이 비쳐 경계가 보입니다.
    const deep = seaColor(40);
    const oceanFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(200, 200),
      new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(deep[0], deep[1], deep[2], THREE.SRGBColorSpace), roughness: 1 }),
    );
    oceanFloor.rotation.x = -Math.PI / 2;
    oceanFloor.position.y = metersToY(seaFloorMeters(40)) - 0.001;
    scene.add(oceanFloor);
    water.receiveShadow = high;
    scene.add(water);

    // ---- 구름: 하늘 상태(초단기예보)만큼, 실제 바람 방향으로 흘러갑니다 ----
    const clouds = buildClouds();
    scene.add(clouds.group);
    let cloudShown = 0; // 지금 덮인 정도(0~1, 부드럽게 바뀜)
    let cloudGoal = 0;
    let drift = { x: 0, z: 0 };

    // ---- 별 · 달 · 우주 집 ----
    const glow = makeGlow();
    const starSpots: number[] = [];
    const starSizes: number[] = [];
    for (let i = 0; i < 1400; i++) {
      const around = Math.random() * Math.PI * 2;
      const up = Math.asin(Math.random()); // 하늘에 고르게
      starSpots.push(60 * Math.cos(up) * Math.cos(around), 60 * Math.sin(up), 60 * Math.cos(up) * Math.sin(around));
      starSizes.push(Math.random());
    }
    const starShape = new THREE.BufferGeometry();
    starShape.setAttribute("position", new THREE.Float32BufferAttribute(starSpots, 3));
    const starPaint = new THREE.PointsMaterial({
      map: glow, color: 0xffffff, size: 3, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
    });
    scene.add(new THREE.Points(starShape, starPaint));

    const moonCanvas = document.createElement("canvas");
    moonCanvas.width = moonCanvas.height = 128;
    const moonTexture = new THREE.CanvasTexture(moonCanvas);
    moonTexture.colorSpace = THREE.SRGBColorSpace;
    const moonSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTexture, fog: false, transparent: true, toneMapped: false }));
    moonSprite.scale.set(1.4, 1.4, 1);
    let drawnMoonAge: number | null = null;
    scene.add(moonSprite);

    const issSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xcfd8ff, fog: false, transparent: true, depthWrite: false, toneMapped: false }));
    issSprite.scale.set(0.6, 0.6, 1);
    issSprite.visible = false;
    scene.add(issSprite);

    // ---- 땅 · 풍력발전기 (높이 자료를 받은 뒤) ----
    const turbines: THREE.Group[] = [];
    let terrain: THREE.Mesh | null = null;
    let grid: HeightGrid | null = null;
    let sea: Uint8Array | null = null;
    let paintedSnow: boolean | null = null;
    let paintedKey = "";
    let cityLights: THREE.Group | null = null;
    let forest: THREE.InstancedMesh | null = null;
    let foam: THREE.Mesh | null = null;
    let satellite: THREE.Texture | null = null;
    const satMix = { value: 1 };
    let seaMarks: THREE.Group | null = null;
    let seaMarksKey = "";
    let energyMarks: THREE.Group | null = null;
    let waterMarks: THREE.Group | null = null;
    let waterKey = "";
    const ARROWS = 420; // 바람 줄기 수
    let arrows: THREE.InstancedMesh | null = null;
    const arrowSpots: { x: number; z: number }[] = [];
    const arrowMatrix = new THREE.Matrix4();
    const arrowTurn = new THREE.Quaternion();
    const arrowScale = new THREE.Vector3();
    const arrowPos = new THREE.Vector3();
    const windUniforms = { time: { value: 0 }, strength: { value: 0.8 } };
    const groundAt = (x: number, z: number) => {
      if (!grid) return 0;
      const col = Math.min(grid.cols - 1, Math.max(0, Math.round((x / SIZE_X + 0.5) * (grid.cols - 1))));
      const row = Math.min(grid.rows - 1, Math.max(0, Math.round((z / SIZE_Z + 0.5) * (grid.rows - 1))));
      return Math.max(0, grid.heights[row * grid.cols + col]);
    };
    let cancelled = false;
    const controller = new AbortController();

    (async () => {
      try {
        const [meta, buffer] = await Promise.all([
          fetch(TERRAIN_META_URL, { signal: controller.signal }).then((r) => r.json()),
          fetch(TERRAIN_BIN_URL, { signal: controller.signal }).then((r) => r.arrayBuffer()),
        ]);
        if (cancelled) return;
        grid = { cols: meta.cols, rows: meta.rows, heights: new Int16Array(buffer) };
        paintedSnow = hasSnow(dataRef.current?.layers.hallasan?.temp ?? null);
        sea = seaDistance(grid);
        // 위성 사진은 없어도 됩니다(받지 못하면 높이로 칠한 색만).
        satellite = await new THREE.TextureLoader().loadAsync(SATELLITE_URL).catch(() => null);
        if (cancelled) return;
        if (satellite) {
          satellite.colorSpace = THREE.SRGBColorSpace;
          satellite.anisotropy = renderer.capabilities.getMaxAnisotropy();
        }
        terrain = buildTerrain(grid, sea, paintedSnow, satellite, satMix);
        foam = buildFoam(grid, sea);
        scene.add(foam);
        scene.add(terrain);
        forest = buildForest(grid, high ? 22000 : 6000);
        scene.add(forest);
        // 야경 불빛(표현용, 실제 건물 위치 아님): 제주시 · 서귀포 시내에 빽빽하게, 읍면 마을은 작게,
        // 해안 일주도로를 따라 얇은 줄로 이어지게. 중산간 · 한라산(높이 250m 넘는 곳)은 어둡게 둡니다.
        // 작고 크기가 다양한 은은한 불빛 — 따뜻한 주황 · 연노랑 · 흰빛을 섞고, 크기는 세 묶음(작음이 대부분).
        {
          const towns: [number, number, number, number][] = [
            // 경도, 위도, 퍼짐(도), 불빛 수
            [126.53, 33.497, 0.035, 1500], // 제주시
            [126.49, 33.485, 0.02, 500], // 제주시 신제주 · 노형
            [126.56, 33.252, 0.03, 900], // 서귀포 시내
            [126.42, 33.252, 0.012, 160], // 중문
            [126.33, 33.462, 0.01, 120], // 애월
            [126.265, 33.41, 0.012, 150], // 한림
            [126.25, 33.222, 0.012, 130], // 대정 · 모슬포
            [126.72, 33.28, 0.01, 90], // 남원
            [126.83, 33.33, 0.01, 100], // 표선
            [126.92, 33.455, 0.012, 140], // 성산
            [126.86, 33.52, 0.009, 80], // 세화
            [126.67, 33.543, 0.012, 130], // 조천 · 함덕
          ];
          const tiers = [
            { size: 1.0, pts: [] as number[], cols: [] as number[] },
            { size: 1.5, pts: [] as number[], cols: [] as number[] },
            { size: 2.2, pts: [] as number[], cols: [] as number[] },
          ];
          const palette = [
            [1.0, 0.62, 0.3], // 따뜻한 주황
            [1.0, 0.86, 0.55], // 연노랑
            [1.0, 0.96, 0.88], // 흰빛
          ];
          let seed = 0;
          const put = (x: number, m: number, z: number) => {
            seed++;
            const r = hash2(seed, 51);
            const t = tiers[r < 0.72 ? 0 : r < 0.94 ? 1 : 2];
            const c = palette[Math.floor(hash2(seed, 52) * 3)];
            const glow = 0.45 + 0.55 * hash2(seed, 53); // 밝기도 조금씩 다르게
            t.pts.push(x, metersToY(m) + 0.004, z);
            t.cols.push(c[0] * glow, c[1] * glow, c[2] * glow);
          };
          const cellOf = (lng: number, lat: number) => lngLatToModel(lng, lat);
          for (const [lng0, lat0, spread, n] of towns) {
            for (let k = 0; k < n; k++) {
              seed++;
              // 가운데가 빽빽한 퍼짐(두 난수의 곱으로 반지름을 줄임)
              const a = hash2(seed, 61) * Math.PI * 2;
              const rr = spread * hash2(seed, 62) * hash2(seed, 63) * 1.6;
              const lng = lng0 + Math.cos(a) * rr * 1.2;
              const lat = lat0 + Math.sin(a) * rr;
              const m = heightAt(grid, lng, lat);
              if (m <= 0 || m > 250) continue;
              const { x, z } = cellOf(lng, lat);
              put(x, m, z);
            }
          }
          // 해안 일주도로: 바닷가 낮은 띠(높이 5~45m)에 듬성듬성 작은 불빛
          for (let k = 0; k < 90000; k++) {
            const col = Math.floor(hash2(k, 71) * grid.cols);
            const row = Math.floor(hash2(k, 72) * grid.rows);
            const m = grid.heights[row * grid.cols + col];
            if (m < 5 || m > 45 || hash2(k, 73) > 0.05) continue;
            const lx = (col / (grid.cols - 1) - 0.5) * SIZE_X;
            const lz = (row / (grid.rows - 1) - 0.5) * SIZE_Z;
            seed++;
            const c = palette[hash2(seed, 74) < 0.6 ? 0 : 1];
            const glow = 0.35 + 0.35 * hash2(seed, 75);
            tiers[0].pts.push(lx, metersToY(m) + 0.004, lz);
            tiers[0].cols.push(c[0] * glow, c[1] * glow, c[2] * glow);
          }
          cityLights = new THREE.Group();
          for (const t of tiers) {
            const geo = new THREE.BufferGeometry();
            geo.setAttribute("position", new THREE.Float32BufferAttribute(t.pts, 3));
            geo.setAttribute("color", new THREE.Float32BufferAttribute(t.cols, 3));
            cityLights.add(new THREE.Points(geo, new THREE.PointsMaterial({ size: t.size, vertexColors: true, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })));
          }
          scene.add(cityLights);
        }
        for (const site of TURBINE_SITES) {
          for (let k = 0; k < site.count; k++) {
            // 한 단지 안에서 일렬로 조금씩 떨어뜨려 세웁니다(대략적 위치).
            const lng = site.lng + Math.cos(site.along) * 0.006 * (k - (site.count - 1) / 2);
            const lat = site.lat + Math.sin(site.along) * 0.005 * (k - (site.count - 1) / 2);
            const { x, z } = lngLatToModel(lng, lat);
            const { group, rotor } = makeTurbine();
            group.position.set(x, metersToY(Math.max(0, heightAt(grid, lng, lat))), z);
            group.rotation.y = Math.PI * 0.75; // 제주 겨울에 많이 부는 북서풍을 바라보게
            rotor.rotation.z = k * 0.9; // 날개가 모두 같은 자세이지 않게
            group.userData.rotor = rotor;
            scene.add(group);
            turbines.push(group);
          }
        }
        // 바람 줄기: 일기예보 바람 지도처럼 가는 흰 줄이 땅 위를 스치듯 흐릅니다(꼬리는 투명, 머리는 밝게).
        // 줄마다 나타났다 사라지는 때를 달리해 반짝이지 않고 자연스럽게 흐르게 합니다. 바람 겹일 때만 보입니다.
        const streak = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(-0.5, 0, 0);
        const phases = new Float32Array(ARROWS);
        for (let i = 0; i < ARROWS; i++) phases[i] = hash2(i, 23);
        streak.setAttribute("phase", new THREE.InstancedBufferAttribute(phases, 1));
        arrows = new THREE.InstancedMesh(
          streak,
          new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            uniforms: windUniforms,
            vertexShader: `attribute float phase; varying vec2 vUv; varying float vPhase;
              void main() { vUv = uv; vPhase = phase; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
            fragmentShader: `uniform float time; uniform float strength; varying vec2 vUv; varying float vPhase;
              void main() {
                float life = fract(time * 0.35 + vPhase);
                float a = pow(vUv.x, 1.6) * (1.0 - abs(vUv.y - 0.5) * 2.0) * sin(life * 3.14159);
                gl_FragColor = vec4(vec3(1.0), a * strength);
              }`,
          }),
          ARROWS,
        );
        arrows.visible = false;
        for (let i = 0; i < ARROWS; i++) arrowSpots.push({ x: (hash2(i, 21) - 0.5) * SIZE_X, z: (hash2(i, 22) - 0.5) * SIZE_Z });
        scene.add(arrows);
        setStatus("ready");
      } catch (error) {
        if (!cancelled) {
          console.error("지형을 불러오지 못했어요", error);
          setStatus("failed");
        }
      }
    })();

    // ---- 미니어처 느낌(고화질만): 위아래를 살짝 흐리게(틸트 시프트) + 채도 + 가장자리 어둡게 ----
    let composer: EffectComposer | null = null;
    let tiltH: ShaderPass | null = null;
    let tiltV: ShaderPass | null = null;
    if (high) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      const saturation = new ShaderPass(HueSaturationShader);
      saturation.uniforms.saturation.value = 0.1;
      composer.addPass(saturation);
      tiltH = new ShaderPass(HorizontalTiltShiftShader);
      tiltV = new ShaderPass(VerticalTiltShiftShader);
      tiltH.uniforms.r.value = tiltV.uniforms.r.value = 0.5; // 화면 가운데 높이가 또렷
      composer.addPass(tiltH);
      composer.addPass(tiltV);
      const vignette = new ShaderPass(VignetteShader);
      vignette.uniforms.offset.value = 0.95;
      vignette.uniforms.darkness.value = 0.85;
      composer.addPass(vignette);
      composer.addPass(new OutputPass());
    }
    const sizeEffects = () => {
      if (!composer || !tiltH || !tiltV) return;
      if (holder.clientWidth <= 0 || holder.clientHeight <= 0) return;
      composer.setSize(holder.clientWidth, holder.clientHeight);
      tiltH.uniforms.h.value = 1.6 / holder.clientWidth;
      tiltV.uniforms.v.value = 1.6 / holder.clientHeight;
    };
    sizeEffects();

    const onResize = () => {
      if (holder.clientWidth <= 0 || holder.clientHeight <= 0) return;
      camera.aspect = holder.clientWidth / holder.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(holder.clientWidth, holder.clientHeight);
      sizeEffects();
    };
    // 누르기: 끌지 않고 눌렀다 뗐을 때만(돌려 보기와 헷갈리지 않게) 그곳 높이 · 어림 기온 · 구역을 알려 주고,
    // 아래 애니메이션에서 그 구역 시점으로 날아갑니다(바다 · 한라산 꼭대기는 그 시점, 땅은 누른 자리).
    let tap: { zone: Zone; x: number; y: number; z: number } | null = null;
    const ray = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downAt: { x: number; y: number } | null = null;
    const onDown = (e: PointerEvent) => (downAt = { x: e.clientX, y: e.clientY });
    const onUp = (e: PointerEvent) => {
      if (!downAt || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 5 || !terrain) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      ray.setFromCamera(pointer, camera);
      const hit = ray.intersectObject(terrain)[0];
      if (!hit) return pickRef.current?.(null);
      const meters = groundAt(hit.point.x, hit.point.z);
      const zone = zoneOf(meters);
      tap = { zone, x: hit.point.x, y: hit.point.y, z: hit.point.z };
      const now = dataRef.current;
      pickRef.current?.({ meters, temp: tempAtHeight(meters, now?.layers.coast?.temp ?? null, now?.layers.hallasan ?? null), zone });
    };
    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointerup", onUp);

    const resizer = new ResizeObserver(onResize);
    resizer.observe(holder);

    // 시점 바꾸기: 고른 시점으로 카메라를 부드럽게 옮깁니다.
    let shownView: ViewpointId | null = viewRef.current;
    let shownKey = viewKeyRef.current;
    let shownPlace: string | null = null;
    // 장소 핀: 감귤색 동그라미 + 흰 테두리 + 아래로 뾰족(바람귤 색)
    // 장소 표시(게임 순간이동 지점 스타일): 하늘로 솟는 가는 빛기둥 + 천천히 도는 빛나는 다이아몬드 + 땅에 퍼지는 빛 고리.
    // 실사 지형을 가리지 않게 모두 반투명 · 빛(더하기 섞기)으로만 그립니다.
    const pin = new THREE.Group();
    // 빛 구슬(따뜻한 둥근 빛) + 나선으로 올라가는 반짝이 가루(애니메이션 영화의 마법 빛 느낌)
    const orbCanvas = document.createElement("canvas");
    orbCanvas.width = orbCanvas.height = 128;
    {
      const g = orbCanvas.getContext("2d")!;
      const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      grad.addColorStop(0, "rgba(255,255,240,1)");
      grad.addColorStop(0.18, "rgba(255,236,170,0.95)");
      grad.addColorStop(0.45, "rgba(255,180,90,0.35)");
      grad.addColorStop(1, "rgba(255,160,80,0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, 128, 128);
    }
    const orbTexture = new THREE.CanvasTexture(orbCanvas);
    const gem = new THREE.Sprite(new THREE.SpriteMaterial({ map: orbTexture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    gem.scale.set(0.07, 0.07, 1);
    const DUST = 36;
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(DUST * 3), 3));
    const dust = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({ map: orbTexture, size: 0.018, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xfff0c0 }),
    );
    const haloCanvas = document.createElement("canvas");
    haloCanvas.width = haloCanvas.height = 128;
    {
      const g = haloCanvas.getContext("2d")!;
      const grad = g.createRadialGradient(64, 64, 10, 64, 64, 64);
      grad.addColorStop(0, "rgba(255,210,150,0.0)");
      grad.addColorStop(0.55, "rgba(255,190,120,0.55)");
      grad.addColorStop(0.7, "rgba(255,230,190,0.9)");
      grad.addColorStop(1, "rgba(255,190,120,0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, 128, 128);
    }
    const haloTexture = new THREE.CanvasTexture(haloCanvas);
    const pinRing = new THREE.Mesh(
      new THREE.PlaneGeometry(0.12, 0.12),
      new THREE.MeshBasicMaterial({ map: haloTexture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    pinRing.rotation.x = -Math.PI / 2;
    pinRing.position.y = 0.004;
    const pinHead = gem;
    pin.add(dust, pinRing, gem);
    pin.visible = false;
    scene.add(pin);
    let flying = 0;
    const flyFrom = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
    const flyTo = { pos: new THREE.Vector3(), target: new THREE.Vector3() };

    const timer = new THREE.Timer();
    let lastSky = -10;
    let shownTime: Date | null = timeRef.current;
    let lastEnvSunY = -2;
    let dayness = 1;
    const sunDir = new THREE.Vector3();

    renderer.setAnimationLoop(() => {
      if (holder.clientWidth <= 0 || holder.clientHeight <= 0) return;
      timer.update();
      const step = Math.min(timer.getDelta(), 0.1);
      const t = timer.getElapsed();
      const now = dataRef.current;
      const state = sceneStateAt(now, timeRef.current);
      if (timeRef.current !== shownTime) {
        shownTime = timeRef.current;
        lastSky = -10; // 시각이 바뀌면 해·달을 바로 다시 계산
      }

      // 장소로 날아가기: 땅 높이를 알아야 해서 지형을 받은 뒤에 계산합니다.
      if (grid && placeRef.current !== shownPlace) {
        const previousPlace = shownPlace;
        shownPlace = placeRef.current;
        const p = placeById(shownPlace);
        if (p && p.id !== "space") {
          if (previousPlace == null) {
            snapshotRef.current?.({
              position: [camera.position.x, camera.position.y, camera.position.z],
              target: [controls.target.x, controls.target.y, controls.target.z],
              zoom: camera.zoom,
              viewpoint: viewRef.current,
            });
          }
          const { x, z } = lngLatToModel(p.lng, p.lat);
          const y = metersToY(Math.max(0, heightAt(grid, p.lng, p.lat)));
          pin.position.set(x, y, z);
          pin.visible = true;
          flying = 1;
          flyFrom.pos.copy(camera.position);
          flyFrom.target.copy(controls.target);
          flyTo.target.set(x, y + 0.02, z);
          flyTo.pos.set(x + p.dist * 0.75, y + p.lift, z + p.dist);
          controls.autoRotate = true;
        } else {
          pin.visible = false;
          controls.autoRotate = false;
          const restore = restoreCameraRef.current;
          if (restore) {
            flying = 1;
            flyFrom.pos.copy(camera.position);
            flyFrom.target.copy(controls.target);
            flyTo.pos.set(...restore.position);
            flyTo.target.set(...restore.target);
            camera.zoom = restore.zoom;
            camera.updateProjectionMatrix();
            restoreCameraRef.current = null;
            restoreCompleteRef.current?.();
            shownView = restore.viewpoint;
          }
          shownView = null; // 아래에서 시점으로 다시 날아가게
          if (p?.id === "space") viewRef.current = "space";
          if (restore) shownView = restore.viewpoint;
        }
      }
      // 누른 곳으로 날아가기(빛 · 커서 시점 비행과 같은 부드러운 이동)
      if (tap) {
        const t = tap;
        tap = null;
        pin.visible = false;
        controls.autoRotate = false;
        flying = 1;
        flyFrom.pos.copy(camera.position);
        flyFrom.target.copy(controls.target);
        if (t.zone === "land") {
          // 지금 보던 방향에서 누른 자리 가까이로
          const dx = camera.position.x - t.x;
          const dz = camera.position.z - t.z;
          const len = Math.hypot(dx, dz) || 1;
          flyTo.target.set(t.x, t.y + 0.02, t.z);
          flyTo.pos.set(t.x + (dx / len) * 0.7, t.y + 0.28, t.z + (dz / len) * 0.7);
        } else {
          const goal = VIEWPOINTS[t.zone];
          flyTo.pos.set(...goal.position).multiplyScalar(cameraPullBack(camera.aspect));
          flyTo.target.set(...goal.target);
          shownView = t.zone; // 화면이 시점 단추를 같은 곳으로 바꿔도 다시 날지 않게
        }
      }
      if ((viewRef.current !== shownView || viewKeyRef.current !== shownKey) && !pin.visible) {
        shownView = viewRef.current;
        shownKey = viewKeyRef.current;
        flying = 1;
        flyFrom.pos.copy(camera.position);
        flyFrom.target.copy(controls.target);
        const goal = VIEWPOINTS[shownView];
        flyTo.pos.set(...goal.position).multiplyScalar(cameraPullBack(camera.aspect));
        flyTo.target.set(...goal.target);
      }
      if (flying > 0) {
        flying = Math.max(0, flying - step / 1.8);
        const k = 1 - Math.pow(flying, 3); // 출발은 빠르게, 도착은 천천히
        camera.position.lerpVectors(flyFrom.pos, flyTo.pos, k);
        controls.target.lerpVectors(flyFrom.target, flyTo.target, k);
      }

      // ---- 해 · 달 · 별 · 우주 집 (1초에 한 번 계산) ----
      if (t - lastSky > 1) {
        lastSky = t;
        const date = state.at;
        const sunPos = SunCalc.getPosition(date, JEJU.lat, JEJU.lng);
        const sunElevation = THREE.MathUtils.radToDeg(sunPos.altitude);
        sunDir.copy(skyDirection(suncalcBearing(sunPos.azimuth), sunElevation));
        skyUniforms.sunPosition.value.copy(sunDir);
        envSky.material.uniforms.sunPosition.value.copy(sunDir);
        sunLight.position.copy(sunDir).multiplyScalar(14);
        dayness = daynessFromSun(sunElevation);

        // 해가 조금이라도 움직였으면 환경광을 다시 만듭니다(무거워서 매번 하지 않음).
        // 이 대기 산란 하늘은 값이 매우 밝아서 땅에는 쓰지 않고, 풍력발전기 같은 물체의 반사에만 씁니다.
        if (Math.abs(sunDir.y - lastEnvSunY) > 0.01) {
          lastEnvSunY = sunDir.y;
          envTarget?.dispose();
          envTarget = pmrem.fromScene(envScene, 0, 0.1, 400);
          (water.material as THREE.MeshPhysicalMaterial).envMap = envTarget.texture;
          (water.material as THREE.MeshPhysicalMaterial).needsUpdate = true;
          turbines.forEach((turbine) =>
            turbine.traverse((part) => {
              if (part instanceof THREE.Mesh) (part.material as THREE.MeshStandardMaterial).envMap = envTarget!.texture;
            }),
          );
        }

        const moonPos = SunCalc.getMoonPosition(date, JEJU.lat, JEJU.lng);
        const moonDir = skyDirection(suncalcBearing(moonPos.azimuth), THREE.MathUtils.radToDeg(moonPos.altitude));
        moonSprite.position.copy(moonDir).multiplyScalar(SKY_RADIUS);
        moonLight.position.copy(moonDir).multiplyScalar(14);
        const age = now?.layers.sky?.moon_age ?? null;
        // 달 모양은 천문연구원 달 나이로만 그립니다. 데이터가 없으면 달을 그리지 않습니다.
        moonSprite.visible = age != null && moonPos.altitude > 0;
        moonLight.intensity = (moonSprite.visible ? 0.6 : 0.35) * (1 - dayness); // 달이 없어도 옅은 밤빛으로 능선 결이 보이게
        if (age != null && age !== drawnMoonAge) {
          drawMoon(moonCanvas, moonPhase(age));
          moonTexture.needsUpdate = true;
          drawnMoonAge = age;
        }

        const iss = now?.layers.space?.iss;
        issSprite.visible = !!iss && issAboveJeju(iss);
        if (iss && issSprite.visible) {
          issSprite.position.copy(skyDirection(bearingDeg(JEJU, { lat: iss.lat, lng: iss.lon }), issElevationDeg(iss))).multiplyScalar(SKY_RADIUS - 2);
        }

        // 구름 양과 흐름
        cloudGoal = cloudsVisibleRef.current ? cloudAmount(state.sky_code) : 0;
        drift = cloudDrift(state.wind_dir, state.wind);

        // 한라산 눈이나 데이터 겹이 바뀌면 땅을 다시 칠합니다.
        const snow = hasSnow(now?.layers.hallasan?.temp ?? null);
        const hall = now?.layers.hallasan ?? null;
        const coastTemp = now?.layers.coast?.temp ?? null;
        const tempLayer = layerRef.current === "temp" && coastTemp != null && hall?.temp != null;
        const key = `${snow}|${tempLayer ? `${coastTemp}|${hall?.temp}` : "base"}`;
        if (forest) forest.visible = !tempLayer && !satellite; // 기온 색이 숲에 가리지 않게 · 위성 사진에는 숲이 이미 보임
        satMix.value = tempLayer ? 0 : 1; // 높이별 기온 겹에서는 데이터 색만
        if (terrain && grid && sea && key !== paintedKey) {
          paintTerrain(terrain.geometry, grid, sea, snow, tempLayer ? (m) => tempAtHeight(m, coastTemp, hall) : null);
          paintedSnow = snow;
          paintedKey = key;
        }
      }

      // 바다 수온 겹: 관측소 값이 바뀔 때만 다시 만들어요.
      const seaOn = layerRef.current === "seatemp";
      const seaKey = seaOn ? JSON.stringify(seaStations(now).map((s) => s.water_temp)) : "";
      if (seaKey !== seaMarksKey || (!seaOn && seaMarks)) {
        if (seaMarks) {
          scene.remove(seaMarks);
          seaMarks.traverse((o) => {
            const m = o as THREE.Mesh;
            m.geometry?.dispose();
            const mat = m.material as THREE.MeshBasicMaterial | undefined;
            mat?.map?.dispose();
            mat?.dispose();
          });
          seaMarks = null;
        }
        if (seaOn) {
          seaMarks = buildSeaTempMarks(seaStations(now));
          scene.add(seaMarks);
        }
        seaMarksKey = seaKey;
      }

      // 에너지 겹: 켜고 끌 때만 만들고 지워요.
      const energyOn = layerRef.current === "energy";
      if (energyOn && !energyMarks) {
        energyMarks = buildEnergyMarks();
        scene.add(energyMarks);
      } else if (!energyOn && energyMarks) {
        scene.remove(energyMarks);
        energyMarks.traverse((o) => {
          const m = o as THREE.Mesh;
          m.geometry?.dispose();
          const mat = m.material as THREE.MeshBasicMaterial | undefined;
          mat?.map?.dispose();
          mat?.dispose();
        });
        energyMarks = null;
      }

      // 물 겹: 지금 한라산 비(실시간)로 물방울 수 · 빠르기를 정해요. 비가 오고 그침이 바뀔 때만 다시 만들어요.
      const waterOn = layerRef.current === "water" && grid != null;
      const flow = waterFlow(now?.layers.hallasan);
      const wKey = waterOn ? `${flow.drops}` : "";
      if (wKey !== waterKey || (!waterOn && waterMarks)) {
        if (waterMarks) {
          scene.remove(waterMarks);
          waterMarks.traverse((o) => {
            const m = o as THREE.Mesh;
            m.geometry?.dispose();
            const mat = m.material as THREE.MeshBasicMaterial | undefined;
            mat?.map?.dispose();
            mat?.dispose();
          });
          waterMarks = null;
        }
        if (waterOn && grid) {
          waterMarks = buildWaterMarks(grid, flow.drops);
          scene.add(waterMarks);
        }
        waterKey = wKey;
      }
      if (waterMarks) waterMarks.userData.update(step, flow.speed);

      sunLight.intensity = 3.4 * Math.pow(dayness, 1.5);
      fillLight.intensity = 0.85 + 0.15 * dayness; // 밤에도 주변광을 넉넉히 — 한라산 · 오름 · 해안선 실루엣이 은은하게
      fillLight.color.setRGB(0.5 + 0.22 * dayness, 0.6 + 0.23 * dayness, 0.92); // 밤은 푸른 달빛 색
      fillLight.intensity = Math.max(0.38, fillLight.intensity * (0.45 + 0.55 * dayness));
      // 도시 점광은 지형 야간 가시성을 확인할 동안 숨깁니다.
      if (cityLights) cityLights.visible = false;
      if (terrain) {
        const land = terrain.material as THREE.MeshStandardMaterial;
        land.emissive.setRGB(0.11, 0.15, 0.19);
        land.emissiveIntensity = 0.65 * (1 - dayness);
      }
      if (forest) {
        const trees = forest.material as THREE.MeshStandardMaterial;
        trees.emissive.setRGB(0.08, 0.12, 0.15);
        trees.emissiveIntensity = 0.45 * (1 - dayness);
      }
      if (foam) (foam.material as THREE.MeshBasicMaterial).opacity = 0.65 * dayness + 0.025 * (1 - dayness);
      if (layerRef.current === "temp") fillLight.intensity = Math.max(fillLight.intensity, 1.4); // 기온 색은 밤에도 보이게
      renderer.toneMappingExposure = 0.92 - 0.22 * dayness; // 밤에 땅이 묻히지 않게 노출을 조금 더
      starPaint.opacity = Math.pow(1 - dayness, 2);
      fog.color.setRGB(0.05 + 0.7 * dayness, 0.07 + 0.76 * dayness, 0.12 + 0.76 * dayness);

      // 구름: 덮인 정도를 목표로 천천히 맞추고, 바람 따라 흘립니다(무늬가 움직임).
      cloudShown += Math.sign(cloudGoal - cloudShown) * Math.min(Math.abs(cloudGoal - cloudShown), step * 0.3);
      clouds.uniforms.cover.value = cloudShown * 0.8;
      clouds.uniforms.offset.value.x -= drift.x * step;
      clouds.uniforms.offset.value.y -= drift.z * step;
      clouds.uniforms.shade.value = 0.25 + 0.75 * dayness; // 밤에는 어두운 구름
      clouds.group.visible = cloudShown > 0.01;
      const overcast = cloudShown;
      sunLight.intensity *= 1 - overcast * 0.55; // 구름이 많으면 햇빛이 약해집니다

      // 풍차: 제주시 풍속
      const spin = windToSpin(state.wind);
      turbines.forEach((turbine) => ((turbine.userData.rotor as THREE.Group).rotation.z -= spin * step));

      // 바다: 물결이 흐르고, 높이는 제주항 실측 조위
      waterNormals.offset.x += step * 0.004;
      waterNormals.offset.y += step * 0.002;
      waterNormals2.offset.x -= step * 0.003;
      waterNormals2.offset.y += step * 0.0035;
      const seaGoal = tideToSeaY(state.tide_cm);
      water.position.y += (seaGoal - water.position.y) * Math.min(1, step * 2);
      if (foam) foam.position.y = water.position.y + 0.0006;

      // 바람 화살표: 불어 가는 쪽으로 흐르고, 섬 범위를 벗어나면 반대쪽에서 다시 들어옵니다.
      const arrow = windArrow(state.wind_dir, state.wind);
      if (arrows) {
        arrows.visible = layerRef.current === "wind" && arrow != null;
        if (arrows.visible && arrow) {
          // 줄의 머리(+x)가 바람이 불어 가는 쪽을 보게 돌리고, 바람이 셀수록 길고 진하게
          arrowTurn.setFromAxisAngle(arrowPos.set(0, 1, 0), Math.atan2(-arrow.z, arrow.x));
          const w = Math.min(state.wind ?? 0, 15);
          arrowScale.set(0.12 + w * 0.025, 1, 0.005 + w * 0.0004);
          windUniforms.time.value = t;
          windUniforms.strength.value = 0.75 + Math.min(w, 10) * 0.025;
          arrowSpots.forEach((spot, i) => {
            spot.x += arrow.x * arrow.speed * step;
            spot.z += arrow.z * arrow.speed * step;
            if (spot.x > SIZE_X / 2) spot.x -= SIZE_X;
            if (spot.x < -SIZE_X / 2) spot.x += SIZE_X;
            if (spot.z > SIZE_Z / 2) spot.z -= SIZE_Z;
            if (spot.z < -SIZE_Z / 2) spot.z += SIZE_Z;
            arrowMatrix.compose(arrowPos.set(spot.x, metersToY(groundAt(spot.x, spot.z)) + 0.035, spot.z), arrowTurn, arrowScale);
            arrows!.setMatrixAt(i, arrowMatrix);
          });
          arrows.instanceMatrix.needsUpdate = true;
        }
      }

      if (pin.visible) {
        pinHead.position.y = 0.06 + Math.sin(t * 2) * 0.008;
        gem.scale.setScalar(0.065 + Math.sin(t * 3) * 0.006);
        const dp = dustGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < DUST; i++) {
          const life = (t * 0.25 + i / DUST) % 1; // 아래에서 위로 올라가며 사라짐
          const ang = i * 2.4 + t * 1.5;
          const r = 0.025 + life * 0.03;
          dp.setXYZ(i, Math.cos(ang) * r, 0.02 + life * 0.22, Math.sin(ang) * r);
        }
        dp.needsUpdate = true;
        const wave = (t * 0.5) % 1;
        pinRing.scale.setScalar(0.6 + wave * 1.4);
        (pinRing.material as THREE.MeshBasicMaterial).opacity = 1 - wave;
        controls.autoRotate = flying <= 0; // 도착하면 천천히 한 바퀴
        controls.autoRotateSpeed = 0.6;
      }
      controls.update();
      if (composer) composer.render();
      else renderer.render(scene, camera);
    });

    return () => {
      cancelled = true;
      controller.abort();
      renderer.setAnimationLoop(null);
      resizer.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointerup", onUp);
      controls.dispose();
      scene.traverse((part) => {
        if (part instanceof THREE.Mesh || part instanceof THREE.Points || part instanceof THREE.Sprite) {
          part.geometry.dispose();
          (Array.isArray(part.material) ? part.material : [part.material]).forEach((m) => m.dispose());
        }
      });
      envSky.geometry.dispose();
      envSky.material.dispose();
      envTarget?.dispose();
      pmrem.dispose();
      waterNormals.dispose();
      waterNormals2.dispose();
      satellite?.dispose();
      composer?.dispose();
      moonTexture.dispose();
      glow.dispose();
      renderer.dispose();
      holder.removeChild(renderer.domElement);
    };
  }, [onUnsupported, quality]);

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <div ref={box} className="h-full w-full touch-none" aria-label="지금의 제주 3D 장면" />
      {status === "loading" && (
        <p role="status" className="absolute inset-0 flex items-center justify-center text-sm text-muted">
          실제 높이 자료로 제주섬을 세우는 중이에요...
        </p>
      )}
      {status === "failed" && (
        <p role="alert" className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-muted">
          지형 자료를 불러오지 못했어요. 새로 고침해 주세요.
        </p>
      )}
    </div>
  );
}
