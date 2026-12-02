// 고해상도 지형 — 실제 높이 자료(web/public/terrain, api/tools/make_terrain.py 로 만듦)를 읽고 색을 정합니다.
// 순수 함수라 화면 없이 테스트합니다.
import { BOUNDS } from "@/lib/jejuModel";

export const TERRAIN_BIN_URL = "/terrain/jeju_height.bin";
export const TERRAIN_META_URL = "/terrain/jeju_height.json";
/** 땅에 입히는 위성 사진(api/tools/make_satellite.py). Sentinel-2 cloudless 2024, EOX — CC BY-NC-SA 4.0 */
export const SATELLITE_URL = "/terrain/jeju_sat.jpg";

/** 실제 비율이면 섬이 너무 납작해 보여서 높이만 2.5배로 키웁니다. */
export const EXAGGERATION = 2.5;
/** 모델 1칸(단위)이 실제로 몇 미터인지: 섬의 동서 길이(약 87km)를 10칸으로 줄였습니다. */
export const METERS_PER_UNIT =
  ((BOUNDS.east - BOUNDS.west) * 111320 * Math.cos((((BOUNDS.south + BOUNDS.north) / 2) * Math.PI) / 180)) / 10;

/** 높이(m) → 모델 높이(단위). */
export function metersToY(meters: number): number {
  return (meters / METERS_PER_UNIT) * EXAGGERATION;
}

export type HeightGrid = { cols: number; rows: number; heights: Int16Array };

/** 경도·위도의 높이(m). 네 칸을 섞어 부드럽게 읽습니다(첫 줄이 북쪽). */
export function heightAt(grid: HeightGrid, lng: number, lat: number): number {
  const fx = ((lng - BOUNDS.west) / (BOUNDS.east - BOUNDS.west)) * (grid.cols - 1);
  const fy = ((BOUNDS.north - lat) / (BOUNDS.north - BOUNDS.south)) * (grid.rows - 1);
  const x = Math.min(Math.max(fx, 0), grid.cols - 1.001);
  const y = Math.min(Math.max(fy, 0), grid.rows - 1.001);
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const tx = x - ix;
  const ty = y - iy;
  const h = (cx: number, cy: number) => grid.heights[cy * grid.cols + cx];
  const top = h(ix, iy) * (1 - tx) + h(ix + 1, iy) * tx;
  const bottom = h(ix, iy + 1) * (1 - tx) + h(ix + 1, iy + 1) * tx;
  return top * (1 - ty) + bottom * ty;
}

/** 칸마다 다른 작은 흔들림(0~1) — 밭이 조각보처럼 보이게 합니다. 같은 칸은 늘 같은 값. */
export function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

type RGB = [number, number, number];
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hex = (n: number): RGB => [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];

// 제주 겨울의 색 (사진 대신 높이와 경사로 칠합니다)
const SEA_SHALLOW = hex(0xb8ab83); // 얕은 바닷속 모래
const SEA_DEEP = hex(0x1e3b45); // 깊은 바닷속
const BASALT = hex(0x45423e); // 해안의 검은 현무암
const FIELD_A = hex(0x6f8a45); // 밭(겨울 보리 · 초록)
const FIELD_B = hex(0x8a7652); // 밭(흙)
const ORCHARD = hex(0x4f6a3c); // 감귤밭 · 방풍림(짙은 초록)
const GRASS = hex(0x93995d); // 중산간 겨울 풀밭(누르스름)
const FOREST = hex(0x2e4a2d); // 숲
const SHRUB = hex(0x5b6346); // 고지대 덤불
const ROCK = hex(0x77716a); // 바위
const SNOW = hex(0xf4f6f8); // 눈

/**
 * 높이(m)와 경사(0 평평 ~ 1 절벽), 칸 흔들림(0~1), 눈 여부로 땅 색을 정합니다.
 */
export function terrainColor(meters: number, slope: number, noise: number, snow: boolean): RGB {
  if (meters < 0) {
    const depth = Math.min(1, -meters / 60);
    return mix(SEA_SHALLOW, SEA_DEEP, depth);
  }
  let color: RGB;
  if (meters < 8) color = mix(BASALT, FIELD_A, meters / 8);
  else if (meters < 200) color = noise < 0.45 ? FIELD_A : noise < 0.82 ? mix(FIELD_A, FIELD_B, 0.65) : ORCHARD;
  else if (meters < 600) color = mix(FIELD_A, GRASS, Math.min(1, (meters - 200) / 200));
  else if (meters < 1400) color = mix(GRASS, FOREST, Math.min(1, (meters - 600) / 150));
  else if (meters < 1750) color = mix(FOREST, SHRUB, Math.min(1, (meters - 1400) / 150));
  else color = mix(SHRUB, ROCK, Math.min(1, (meters - 1750) / 100));
  // 가파른 곳은 바위가 드러납니다.
  // (높이를 2.5배 키워서 오름도 가팔라 보이므로, 정말 가파른 곳만)
  color = mix(color, ROCK, Math.min(1, Math.max(0, (slope - 0.6) * 2.5)));
  // 한라산이 영하면 높은 곳부터 눈이 덮입니다(가파른 곳은 덜 쌓임).
  if (snow && meters > 1200) color = mix(color, SNOW, Math.min(1, (meters - 1200) / 250) * (1 - slope * 0.6));
  // 아주 작은 밝기 흔들림으로 단조로움을 없앱니다.
  const shade = 0.94 + noise * 0.12;
  return [color[0] * shade, color[1] * shade, color[2] * shade];
}

/**
 * 바다 칸이 해안에서 몇 칸 떨어져 있는지(최대 max). 이 높이 자료는 제주 바다를 대부분 0m 로 담고 있어서
 * 바닷속 깊이를 알 수 없습니다. 그래서 "해안에서 멀수록 깊어 보이게" 색과 모양을 정하는 데만 씁니다(실제 수심 아님).
 * 땅 칸은 0, 바다 칸은 1 이상.
 */
export function seaDistance(grid: HeightGrid, max = 40): Uint8Array {
  const { cols, rows, heights } = grid;
  const dist = new Uint8Array(cols * rows).fill(255);
  const queue = new Int32Array(cols * rows);
  let head = 0;
  let tail = 0;
  for (let i = 0; i < heights.length; i++) {
    if (heights[i] > 0) {
      dist[i] = 0;
      queue[tail++] = i;
    }
  }
  while (head < tail) {
    const i = queue[head++];
    const next = dist[i] + 1;
    if (next > max) continue;
    const c = i % cols;
    for (const j of [i - cols, i + cols, c > 0 ? i - 1 : -1, c < cols - 1 ? i + 1 : -1]) {
      if (j >= 0 && j < dist.length && dist[j] > next) {
        dist[j] = next;
        queue[tail++] = j;
      }
    }
  }
  for (let i = 0; i < dist.length; i++) if (dist[i] === 255) dist[i] = max;
  return dist;
}

const SEA_NEAR = hex(0x4fb3a8); // 해안 가까운 얕은 바다(옥빛)
const SEA_MID = hex(0x1d7189);
const SEA_FAR = hex(0x0c3550);

/** 해안에서 떨어진 칸 수 → 바닷속 색(옥빛 → 짙은 파랑). */
export function seaColor(distanceCells: number): RGB {
  if (distanceCells <= 4) return mix(SEA_NEAR, SEA_MID, distanceCells / 4);
  return mix(SEA_MID, SEA_FAR, Math.min(1, (distanceCells - 4) / 30));
}

/** 해안에서 떨어진 칸 수 → 바닷속을 얼마나 낮출지(m, 표현용). */
export function seaFloorMeters(distanceCells: number): number {
  return -(3 + Math.min(distanceCells, 40) * 3);
}
