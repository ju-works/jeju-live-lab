// 우주 집(ISS)이 제주 하늘을 지나가는 시각 계산. 궤도 요소(TLE) + satellite.js(SGP4 궤도 계산).
// 순수 함수라 화면 없이 테스트합니다. 계산 결과는 "예보"라서 궤도 요소가 오래될수록 몇 분씩 어긋날 수 있어요.
import SunCalc from "suncalc";
import {
  degreesLat,
  degreesLong,
  degreesToRadians,
  ecfToLookAngles,
  eciToEcf,
  eciToGeodetic,
  gstime,
  jday,
  propagate,
  radiansToDegrees,
  sunPos,
  twoline2satrec,
  type SatRec,
} from "satellite.js";
import { compassName } from "@/lib/scene";

export type Tle = { name?: string; line1: string; line2: string; epoch?: string; source?: string };

/** 관찰하는 곳: 제주시(해안). 높이는 0km 로 둡니다. */
export const OBSERVER = { lat: 33.4996, lng: 126.5312, heightKm: 0 };

export type SkyPoint = {
  at: Date;
  /** 지평선에서 몇 도 위(0 지평선, 90 머리 위). */
  elevation: number;
  /** 방위각(북 0, 동 90, 남 180, 서 270). */
  azimuth: number;
  rangeKm: number;
  /** 우주정거장이 햇빛을 받고 있는지(지구 그림자 밖). */
  sunlit: boolean;
  lat: number;
  lon: number;
  altitudeKm: number;
};

export type { SatRec };

export function satrecOf(tle: Tle): SatRec {
  return twoline2satrec(tle.line1, tle.line2);
}

const EARTH_RADIUS_KM = 6378.137;

/**
 * 우주정거장이 햇빛을 받는지: 지구를 해 반대쪽으로 길게 뻗은 원기둥 그림자로 어림합니다.
 * 해 쪽에 있거나, 그림자 원기둥(지구 반지름) 밖이면 햇빛을 받아요.
 */
export function inSunlight(sun: { x: number; y: number; z: number }, sat: { x: number; y: number; z: number }): boolean {
  const len = Math.hypot(sun.x, sun.y, sun.z);
  const ux = sun.x / len;
  const uy = sun.y / len;
  const uz = sun.z / len;
  const along = sat.x * ux + sat.y * uy + sat.z * uz;
  if (along > 0) return true;
  const perp = Math.sqrt(Math.max(0, sat.x ** 2 + sat.y ** 2 + sat.z ** 2 - along ** 2));
  return perp > EARTH_RADIUS_KM;
}

/** 그 시각 우주정거장이 제주 하늘 어디에 있는지. 계산이 안 되면 null. */
export function skyPoint(satrec: SatRec, at: Date): SkyPoint | null {
  const pv = propagate(satrec, at);
  if (!pv || !pv.position || typeof pv.position === "boolean") return null;
  const position = pv.position;
  const gmst = gstime(at);
  const observer = { latitude: degreesToRadians(OBSERVER.lat), longitude: degreesToRadians(OBSERVER.lng), height: OBSERVER.heightKm };
  const look = ecfToLookAngles(observer, eciToEcf(position, gmst));
  const geo = eciToGeodetic(position, gmst);
  const jd = jday(at);
  const [sx, sy, sz] = sunPos(jd).rsun; // 해 위치(천문단위, 지구 중심 기준)
  const sunlit = inSunlight({ x: sx, y: sy, z: sz }, position);
  return {
    at,
    elevation: radiansToDegrees(look.elevation),
    azimuth: (radiansToDegrees(look.azimuth) + 360) % 360,
    rangeKm: look.rangeSat,
    sunlit,
    lat: degreesLat(geo.latitude),
    lon: degreesLong(geo.longitude),
    altitudeKm: geo.height,
  };
}

/** 관찰하는 곳의 해 높이(도). 해가 -6도보다 낮으면 하늘이 충분히 어두워요(시민박명 끝). */
export function observerSunAltitude(at: Date): number {
  return (SunCalc.getPosition(at, OBSERVER.lat, OBSERVER.lng).altitude * 180) / Math.PI;
}

export type Pass = {
  start: Date;
  peak: Date;
  end: Date;
  maxElevation: number;
  startDir: string;
  peakDir: string;
  endDir: string;
  /** 맨눈으로 볼 수 있는 통과: 하늘이 어둡고(해 -6도 아래), 우주정거장은 햇빛을 받고, 10도보다 높이 뜰 때. */
  visible: boolean;
  /** 보이는 동안의 분(보이는 통과만). */
  visibleMinutes: number;
};

const MIN_ELEVATION = 10;
const DARK_SUN = -6;

function isVisibleAt(p: SkyPoint): boolean {
  return p.elevation >= MIN_ELEVATION && p.sunlit && observerSunAltitude(p.at) <= DARK_SUN;
}

/**
 * from 부터 hours 시간 동안 지평선 위로 올라오는 통과를 모두 찾습니다(step 초 간격으로 살핌).
 * 지평선(0도) 위에 있는 동안을 한 번의 통과로 봅니다.
 */
export function findPasses(tle: Tle, from: Date, hours = 24, stepSeconds = 20): Pass[] {
  const satrec = satrecOf(tle);
  const passes: Pass[] = [];
  let current: SkyPoint[] = [];
  const steps = Math.ceil((hours * 3600) / stepSeconds);
  const close = () => {
    if (current.length < 2) {
      current = [];
      return;
    }
    const peak = current.reduce((a, b) => (b.elevation > a.elevation ? b : a));
    const seen = current.filter(isVisibleAt);
    passes.push({
      start: current[0].at,
      peak: peak.at,
      end: current[current.length - 1].at,
      maxElevation: peak.elevation,
      startDir: compassName(current[0].azimuth),
      peakDir: compassName(peak.azimuth),
      endDir: compassName(current[current.length - 1].azimuth),
      visible: seen.length > 0,
      visibleMinutes: Math.round((seen.length * stepSeconds) / 60),
    });
    current = [];
  };
  for (let i = 0; i <= steps; i += 1) {
    const at = new Date(from.getTime() + i * stepSeconds * 1000);
    const p = skyPoint(satrec, at);
    if (p && p.elevation > 0) current.push(p);
    else close();
  }
  close();
  return passes;
}

/** 팔을 쭉 뻗었을 때 주먹 하나가 하늘의 약 10도(흔히 쓰는 어림). 아이용 높이 표현. */
export function fists(elevation: number): number {
  return Math.max(1, Math.round(elevation / 10));
}

/** 한국 시각 "19:42". */
export function kstClock(at: Date): string {
  const kst = new Date(at.getTime() + 9 * 3600 * 1000);
  return `${String(kst.getUTCHours()).padStart(2, "0")}:${String(kst.getUTCMinutes()).padStart(2, "0")}`;
}

/** 한국 날짜 "12월 1일". */
export function kstDay(at: Date): string {
  const kst = new Date(at.getTime() + 9 * 3600 * 1000);
  return `${kst.getUTCMonth() + 1}월 ${kst.getUTCDate()}일`;
}

/** 하늘 원 그림 위 좌표: 가운데가 머리 위, 가장자리가 지평선, 위쪽이 북쪽. r 은 원의 반지름. */
export function domeXY(elevation: number, azimuth: number, r: number): { x: number; y: number } {
  const d = ((90 - Math.max(0, elevation)) / 90) * r;
  const a = (azimuth * Math.PI) / 180;
  return { x: d * Math.sin(a), y: -d * Math.cos(a) };
}

/** 한 번의 통과를 stepSeconds 간격 점으로(하늘 지도에 길을 그릴 때). */
export function passPath(tle: Tle, pass: Pick<Pass, "start" | "end">, stepSeconds = 5): SkyPoint[] {
  const satrec = satrecOf(tle);
  const out: SkyPoint[] = [];
  for (let t = pass.start.getTime(); t <= pass.end.getTime(); t += stepSeconds * 1000) {
    const p = skyPoint(satrec, new Date(t));
    if (p) out.push(p);
  }
  return out;
}
