// 지구본 위 우주 집: 앞으로 90분 길(땅 위 자취), 정사영 투영, "지금 어느 나라 위?" 판정. 순수 함수.
// 나라 경계: public/geo/countries-110m.json (Natural Earth 1:110m, 퍼블릭 도메인). 작은 섬나라는 빠질 수 있어요.
import { skyPoint, type SatRec } from "@/lib/passes";

export type LatLon = { lat: number; lon: number };
export type Country = { n: string; p: [number, number][][] }; // 이름, 바깥 고리들([경도, 위도])

/** from 부터 minutes 분 동안 stepSec 초 간격으로 우주 집 바로 아래 땅의 위치. */
export function groundTrack(satrec: SatRec, from: Date, minutes = 90, stepSec = 60): LatLon[] {
  const out: LatLon[] = [];
  for (let t = 0; t <= minutes * 60; t += stepSec) {
    const p = skyPoint(satrec, new Date(from.getTime() + t * 1000));
    if (p) out.push({ lat: p.lat, lon: p.lon });
  }
  return out;
}

const rad = (d: number) => (d * Math.PI) / 180;

/** 정사영(지구본 사진처럼): 가운데(lat0, lon0)를 보는 반지름 r 의 원. 뒤쪽 점은 테두리로 붙여요. */
export function project(p: LatLon, c: LatLon, r: number): { x: number; y: number; front: boolean } {
  const [φ, λ, φ0, λ0] = [rad(p.lat), rad(p.lon), rad(c.lat), rad(c.lon)];
  const cosc = Math.sin(φ0) * Math.sin(φ) + Math.cos(φ0) * Math.cos(φ) * Math.cos(λ - λ0);
  let x = r * Math.cos(φ) * Math.sin(λ - λ0);
  let y = -r * (Math.cos(φ0) * Math.sin(φ) - Math.sin(φ0) * Math.cos(φ) * Math.cos(λ - λ0));
  if (cosc < 0) {
    const k = r / Math.max(1e-6, Math.hypot(x, y));
    x *= k;
    y *= k;
  }
  return { x, y, front: cosc >= 0 };
}

function inRing(lon: number, lat: number, ring: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** 큰 바다 이름(대략). 나라 경계에 들지 않을 때만 씁니다. */
export function oceanName({ lat, lon }: LatLon): string {
  if (lat > 66) return "북극해";
  if (lat < -55) return "남극해";
  if (lon >= 20 && lon <= 100 && lat < 30) return "인도양";
  if (lon > 100 && lon <= 145 && lat < -10) return "인도양";
  if (lon >= -70 && lon < 20) return "대서양";
  if (lon >= -100 && lon < -70 && lat > 8) return "대서양";
  return "태평양";
}

/** 지금 아래가 어느 나라인지, 아니면 어느 바다인지. */
export function whereIs(p: LatLon, countries: Country[]): { name: string; land: boolean } {
  const hit = countries.find((c) => c.p.some((ring) => inRing(p.lon, p.lat, ring)));
  return hit ? { name: hit.n, land: true } : { name: oceanName(p), land: false };
}

const POOL = ["대한민국", "미국", "브라질", "오스트레일리아", "인도", "러시아", "태평양", "대서양", "인도양"];

/** 퀴즈 보기 3개: 정답 + 다른 2개(seed 로 섞어서 늘 같은 순서). */
export function quizChoices(answer: string, seed: number): string[] {
  const others = POOL.filter((n) => n !== answer);
  const a = others[seed % others.length];
  const b = others[(seed * 7 + 3) % others.length] === a ? others[(seed + 1) % others.length] : others[(seed * 7 + 3) % others.length];
  const list = [answer, a, b];
  const k = seed % 3;
  return [...list.slice(k), ...list.slice(0, k)];
}
