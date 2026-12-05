// 오늘 밤 제주 하늘: 밝은 별 · 별자리 선을 "지금 시각"으로 계산(키 · 패키지 추가 없음).
// 별 좌표: J2000 적경 · 적위(도), SIMBAD 값을 소수 둘째 자리로 반올림. 세차 · 대기 굴절은 뺐어요(아이 하늘 지도에는 충분).
import SunCalc from "suncalc";
import constellationData from "@/data/constellations.json";
import constellationLinesData from "@/data/constellation_lines.json";
import { canopusNight, maxAltitude, SEOGWIPO, starAltAz } from "@/lib/canopus";
import type { Weather } from "@/lib/now";

export const JEJU_CITY = { lat: 33.5, lon: 126.53 };

export type Star = { id: string; name: string; ra: number; dec: number; mag: number };
export type Constellation = { id: string; name: string; season: "겨울" | "봄" | "여름" | "가을" | "1년 내내"; hint: string; stars: string[]; lines: [string, string][] };

// 밝은 별(이름은 아이 말 + 흔히 쓰는 이름)
export const STARS: Star[] = [
  // 오리온
  { id: "betelgeuse", name: "베텔게우스", ra: 88.79, dec: 7.41, mag: 0.5 },
  { id: "rigel", name: "리겔", ra: 78.63, dec: -8.2, mag: 0.1 },
  { id: "bellatrix", name: "벨라트릭스", ra: 81.28, dec: 6.35, mag: 1.6 },
  { id: "saiph", name: "사이프", ra: 86.94, dec: -9.67, mag: 2.1 },
  { id: "mintaka", name: "민타카", ra: 83.0, dec: -0.3, mag: 2.2 },
  { id: "alnilam", name: "알닐람", ra: 84.05, dec: -1.2, mag: 1.7 },
  { id: "alnitak", name: "알니탁", ra: 85.19, dec: -1.94, mag: 1.8 },
  // 겨울 별들
  { id: "sirius", name: "시리우스", ra: 101.29, dec: -16.72, mag: -1.5 },
  { id: "procyon", name: "프로키온", ra: 114.83, dec: 5.22, mag: 0.4 },
  { id: "aldebaran", name: "알데바란", ra: 68.98, dec: 16.51, mag: 0.9 },
  { id: "pleiades", name: "좀생이별(플레이아데스)", ra: 56.87, dec: 24.11, mag: 1.6 },
  { id: "castor", name: "카스토르", ra: 113.65, dec: 31.89, mag: 1.6 },
  { id: "pollux", name: "폴룩스", ra: 116.33, dec: 28.03, mag: 1.1 },
  { id: "capella", name: "카펠라", ra: 79.17, dec: 46.0, mag: 0.1 },
  { id: "canopus", name: "노인성(카노푸스)", ra: 95.99, dec: -52.7, mag: -0.7 },
  // 봄
  { id: "regulus", name: "레굴루스", ra: 152.09, dec: 11.97, mag: 1.4 },
  { id: "arcturus", name: "아크투루스", ra: 213.92, dec: 19.18, mag: -0.1 },
  { id: "spica", name: "스피카", ra: 201.3, dec: -11.16, mag: 1.0 },
  // 여름
  { id: "vega", name: "직녀성(베가)", ra: 279.23, dec: 38.78, mag: 0.0 },
  { id: "deneb", name: "데네브", ra: 310.36, dec: 45.28, mag: 1.3 },
  { id: "altair", name: "견우성(알타이르)", ra: 297.7, dec: 8.87, mag: 0.8 },
  { id: "antares", name: "안타레스", ra: 247.35, dec: -26.43, mag: 1.0 },
  { id: "shaula", name: "샤울라(전갈 꼬리)", ra: 263.4, dec: -37.1, mag: 1.6 },
  // 북쪽 하늘
  { id: "polaris", name: "북극성", ra: 37.95, dec: 89.26, mag: 2.0 },
  { id: "dubhe", name: "두베", ra: 165.93, dec: 61.75, mag: 1.8 },
  { id: "merak", name: "메라크", ra: 165.46, dec: 56.38, mag: 2.4 },
  { id: "phecda", name: "페크다", ra: 178.46, dec: 53.69, mag: 2.4 },
  { id: "megrez", name: "메그레즈", ra: 183.86, dec: 57.03, mag: 3.3 },
  { id: "alioth", name: "알리오스", ra: 193.51, dec: 55.96, mag: 1.8 },
  { id: "mizar", name: "미자르", ra: 200.98, dec: 54.93, mag: 2.2 },
  { id: "alkaid", name: "알카이드", ra: 206.89, dec: 49.31, mag: 1.9 },
  { id: "caph", name: "카프", ra: 2.29, dec: 59.15, mag: 2.3 },
  { id: "schedar", name: "셰다르", ra: 10.13, dec: 56.54, mag: 2.2 },
  { id: "gcas", name: "감마 카시오페이아", ra: 14.18, dec: 60.72, mag: 2.4 },
  { id: "ruchbah", name: "루크바", ra: 21.45, dec: 60.24, mag: 2.7 },
  { id: "segin", name: "세긴", ra: 28.6, dec: 63.67, mag: 3.4 },
  // 가을
  { id: "alpheratz", name: "알페라츠", ra: 2.1, dec: 29.09, mag: 2.1 },
  { id: "scheat", name: "셰아트", ra: 345.94, dec: 28.08, mag: 2.4 },
  { id: "markab", name: "마르카브", ra: 346.19, dec: 15.21, mag: 2.5 },
  { id: "algenib", name: "알게니브", ra: 3.31, dec: 15.18, mag: 2.8 },
  // 추가 검증 별(J2000 SIMBAD)
  { id: "denebola", name: "데네볼라", ra: 177.26, dec: 14.57, mag: 2.1 },
  { id: "algieba", name: "알기에바", ra: 154.99, dec: 19.84, mag: 2.0 },
  { id: "sadr", name: "사드르", ra: 305.56, dec: 40.26, mag: 2.2 },
  { id: "albireo", name: "알비레오", ra: 292.68, dec: 27.96, mag: 3.1 },
  { id: "alderamin", name: "알데라민", ra: 319.64, dec: 62.59, mag: 2.5 },
  { id: "alphirk", name: "알피르크", ra: 322.16, dec: 70.56, mag: 3.2 },
  { id: "kochab", name: "코카브", ra: 222.68, dec: 74.16, mag: 2.1 },
  { id: "pherkad", name: "페르카드", ra: 230.18, dec: 71.83, mag: 3.0 },
  { id: "adhara", name: "아다라", ra: 104.66, dec: -28.97, mag: 1.5 },
  { id: "mirfak", name: "미르파크", ra: 51.08, dec: 49.86, mag: 1.8 },
  { id: "algol", name: "알골", ra: 47.04, dec: 40.96, mag: 2.1 },
  { id: "menkalinan", name: "멘칼리난", ra: 89.88, dec: 44.95, mag: 1.9 },
  { id: "alphecca", name: "알페카", ra: 233.67, dec: 26.71, mag: 2.2 },
];

export const CONSTELLATIONS: Constellation[] = [
  { id: "orion", name: "오리온자리", season: "겨울", hint: "허리띠 별 세 개가 나란히!", stars: ["betelgeuse", "bellatrix", "mintaka", "alnilam", "alnitak", "saiph", "rigel"], lines: [["betelgeuse", "bellatrix"], ["betelgeuse", "alnitak"], ["bellatrix", "mintaka"], ["mintaka", "alnilam"], ["alnilam", "alnitak"], ["alnitak", "saiph"], ["mintaka", "rigel"], ["saiph", "rigel"]] },
  { id: "winter-triangle", name: "겨울 대삼각형", season: "겨울", hint: "가장 밝은 별 시리우스를 찾아봐", stars: ["betelgeuse", "sirius", "procyon"], lines: [["betelgeuse", "sirius"], ["sirius", "procyon"], ["procyon", "betelgeuse"]] },
  { id: "gemini", name: "쌍둥이자리", season: "겨울", hint: "나란한 밝은 별 두 개", stars: ["castor", "pollux"], lines: [["castor", "pollux"]] },
  { id: "taurus", name: "황소자리 · 좀생이별", season: "겨울", hint: "붉은 눈 알데바란, 옆에 작은 별 무리", stars: ["aldebaran", "pleiades"], lines: [["aldebaran", "pleiades"]] },
  { id: "canopus", name: "노인성", season: "겨울", hint: "남쪽 수평선 바로 위, 제주라서 보여요", stars: ["canopus"], lines: [] },
  { id: "leo", name: "사자자리", season: "봄", hint: "사자의 심장 레굴루스와 꼬리 데네볼라", stars: ["regulus", "algieba", "denebola"], lines: [["regulus", "algieba"], ["algieba", "denebola"]] },
  { id: "spring-curve", name: "봄의 큰 곡선", season: "봄", hint: "북두칠성 손잡이 → 아크투루스 → 스피카", stars: ["alkaid", "arcturus", "spica"], lines: [["alkaid", "arcturus"], ["arcturus", "spica"]] },
  { id: "summer-triangle", name: "여름 대삼각형", season: "여름", hint: "직녀성 · 견우성 · 데네브", stars: ["vega", "altair", "deneb"], lines: [["vega", "altair"], ["altair", "deneb"], ["deneb", "vega"]] },
  { id: "cygnus", name: "백조자리", season: "여름", hint: "은하수 위 큰 십자가 모양", stars: ["deneb", "sadr", "albireo"], lines: [["deneb", "sadr"], ["sadr", "albireo"]] },
  { id: "scorpius", name: "전갈자리", season: "여름", hint: "붉은 안타레스, 남쪽 낮게 꼬리까지", stars: ["antares", "shaula"], lines: [["antares", "shaula"]] },
  { id: "pegasus", name: "페가수스 사각형", season: "가을", hint: "큰 네모를 찾아봐", stars: ["alpheratz", "scheat", "markab", "algenib"], lines: [["alpheratz", "scheat"], ["scheat", "markab"], ["markab", "algenib"], ["algenib", "alpheratz"]] },
  { id: "cassiopeia", name: "카시오페이아자리", season: "1년 내내", hint: "W 모양 별 다섯 개", stars: ["caph", "schedar", "gcas", "ruchbah", "segin"], lines: [["caph", "schedar"], ["schedar", "gcas"], ["gcas", "ruchbah"], ["ruchbah", "segin"]] },
  { id: "dipper", name: "북두칠성", season: "1년 내내", hint: "국자 모양, 끝 두 별로 북극성 찾기", stars: ["dubhe", "merak", "phecda", "megrez", "alioth", "mizar", "alkaid", "polaris"], lines: [["dubhe", "merak"], ["merak", "phecda"], ["phecda", "megrez"], ["megrez", "dubhe"], ["megrez", "alioth"], ["alioth", "mizar"], ["mizar", "alkaid"]] },
  { id: "ursa-minor", name: "작은곰자리", season: "1년 내내", hint: "북극성과 코카브를 잇는 작은 국자", stars: ["polaris", "kochab", "pherkad"], lines: [["polaris", "kochab"], ["kochab", "pherkad"]] },
  { id: "auriga", name: "마차부자리", season: "겨울", hint: "밝은 카펠라와 멘칼리난", stars: ["capella", "menkalinan"], lines: [["capella", "menkalinan"]] },
  { id: "canis-major", name: "큰개자리", season: "겨울", hint: "시리우스와 아다라가 남쪽에서 빛나요", stars: ["sirius", "adhara"], lines: [["sirius", "adhara"]] },
  { id: "perseus", name: "페르세우스자리", season: "가을", hint: "미르파크와 알골이 은하수를 따라 이어져요", stars: ["mirfak", "algol"], lines: [["mirfak", "algol"]] },
  { id: "cepheus", name: "세페우스자리", season: "1년 내내", hint: "알데라민과 알피르크", stars: ["alderamin", "alphirk"], lines: [["alderamin", "alphirk"]] },
];

const byId = new Map(STARS.map((s) => [s.id, s]));
export type SkyStar = Star & { elevation: number; azimuth: number };

/** 그 시각 제주 하늘의 별(높이 · 방향). */
export function skyStars(at: Date, place = JEJU_CITY): SkyStar[] {
  return STARS.map((s) => ({ ...s, ...starAltAz(s, place.lat, place.lon, at) }));
}

/** 그 시각 떠 있는 별자리(별 절반 이상이 수평선 10도 위). */
export function visibleConstellations(at: Date, place = JEJU_CITY): Constellation[] {
  return CONSTELLATIONS.filter((c) => {
    const up = c.stars.filter((id) => starAltAz(byId.get(id)!, place.lat, place.lon, at).elevation > (c.id === "canopus" ? 0 : 10)).length;
    return up * 2 >= c.stars.length && up > 0;
  });
}

/** 방위(도) → 아이 말 방향 */
export function direction(az: number): string {
  return ["북쪽", "북동쪽", "동쪽", "남동쪽", "남쪽", "남서쪽", "서쪽", "북서쪽"][Math.round(az / 45) % 8];
}

/** 달: 높이 · 방향 · 밝은 부분(0~1) · 차오르는지 */
export function moonNow(at: Date, place = JEJU_CITY) {
  const p = SunCalc.getMoonPosition(at, place.lat, place.lon);
  const ill = SunCalc.getMoonIllumination(at);
  return { elevation: (p.altitude * 180) / Math.PI, azimuth: (((p.azimuth * 180) / Math.PI + 180) % 360 + 360) % 360, fraction: ill.fraction, waxing: ill.phase < 0.5 };
}

/** 해가 진 뒤 충분히 어두운지(해 높이 -12도 아래) */
export function isDark(at: Date, place = JEJU_CITY): boolean {
  return (SunCalc.getPosition(at, place.lat, place.lon).altitude * 180) / Math.PI < -12;
}

/** 그날(KST) 저녁 h시 시각 */
export function tonightAt(now: Date, hour: number): Date {
  const kst = new Date(now.getTime() + 9 * 3600000);
  return new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate(), hour - 9, 0, 0));
}

// ── 오늘 밤 별 보기: 기상청 초단기예보(/now 제주시 하늘) 그대로 한 줄. 판단은 선생님 · 가족 ──
const SKY_SAY: Record<number, string> = {
  1: "구름이 적어서 별 보기 좋은 하늘이에요",
  3: "구름 사이로 밝은 별만 보일 수 있어요",
  4: "구름에 가려 별이 잘 안 보일 것 같아요",
};

export function starWatch(coast: Weather | null | undefined): { line: string; sub: string } {
  if (!coast) return { line: "하늘 상태를 받지 못했어요 —", sub: "기상청 값이 없어서 짐작하지 않아요." };
  const night = (coast.sky_next ?? []).filter((p) => {
    const h = Number(p.time.slice(0, 2));
    return h >= 19 || h <= 4;
  });
  if (coast.pty && coast.pty > 0) return { line: `지금 하늘: ${coast.pty_label ?? "비 · 눈"}. 구름 뒤 별은 안 보여요.`, sub: `기상청 관측 ${coast.observed_at}` };
  if (night.length > 0) {
    const p = night[0];
    return { line: `밤 ${p.time} 제주시 하늘 ${p.sky_label ?? "—"}: ${SKY_SAY[p.sky_code] ?? "하늘 상태를 확인해요"}.`, sub: `기상청 초단기예보 (${coast.observed_at} 발표 기준)` };
  }
  if (coast.sky_code == null) return { line: "하늘 상태 값이 없어요 —", sub: "기상청 값이 없어서 짐작하지 않아요." };
  return {
    line: `지금 제주시 하늘 ${coast.sky_label ?? "—"}: ${SKY_SAY[coast.sky_code] ?? "하늘 상태를 확인해요"}.`,
    sub: `기상청 ${coast.observed_at}. 밤 예보는 6시간 앞까지만 나와서, 저녁에 다시 열면 밤 하늘이 보여요.`,
  };
}

// ── 제주라서 보여요: 위도로 계산(제주 33.5° · 서귀포 33.25° · 서울 37.57°) ──
const SEOUL_LAT = 37.57;
const SHAULA_DEC = -37.1;

export function jejuSpecial(now: Date) {
  const n = canopusNight(now);
  return {
    canopus: { jeju: maxAltitude(SEOGWIPO.lat), seoul: maxAltitude(SEOUL_LAT), best: n.best },
    shaula: { jeju: maxAltitude(JEJU_CITY.lat, SHAULA_DEC), seoul: maxAltitude(SEOUL_LAT, SHAULA_DEC) },
  };
}

// ── 공식 IAU 88개 별자리 중 제주시 도심(33.5°N, KST) 관측 가능 전체(79종) ──
export type JejuConstellation = {
  id: string;
  abbr: string;
  name: string;
  en: string;
  visibility: "full" | "partial";
  season: "봄" | "여름" | "가을" | "겨울" | "연중";
  bestMonths: string;
  bestTime: string;
  direction: string;
  decRange: [number, number];
  majorStars: string[];
  leadStar: { name: string; ra: number; dec: number; mag: number };
  summary: string;
};

export const IAU_COUNTS = constellationData.counts;
export const SEOGWIPO_SPECIAL = constellationData.seogwipoSpecial;
export const IAU_CONSTELLATIONS = constellationData.constellations as JejuConstellation[];

/** 선택한 시각(KST) 기준 대표 별 고도·방향·실제 관측 가능 여부(추천 관측 정보와 구분). */
export function constellationLiveStatus(c: JejuConstellation, at: Date, place = JEJU_CITY) {
  const pos = starAltAz(c.leadStar, place.lat, place.lon, at);
  const minEl = c.visibility === "partial" ? 0 : 10;
  return {
    elevation: pos.elevation,
    azimuth: pos.azimuth,
    direction: direction(pos.azimuth),
    dark: isDark(at, place),
    visibleNow: pos.elevation > minEl,
  };
}

/** 추천 월 문자열("11~1월", "1~12월 (연중)")에 month(1~12)가 포함되는지 확인. */
export function constellationMatchesMonth(c: JejuConstellation, month: number): boolean {
  if (c.season === "연중") return true;
  const m = c.bestMonths.match(/^(\d+)~(\d+)월/);
  if (!m) return false;
  const start = Number(m[1]);
  const end = Number(m[2]);
  return start <= end ? month >= start && month <= end : month >= start || month <= end;
}

/** 현재 월(KST) 번호(1~12). */
export function kstMonth(at: Date): number {
  return new Date(at.getTime() + 9 * 3600000).getUTCMonth() + 1;
}

export const IAU_LINES_META = {
  source: constellationLinesData.source,
  license: constellationLinesData.license,
  url: constellationLinesData.url,
  count: constellationLinesData.count,
};

const linesMap = constellationLinesData.lines as Record<string, number[][][]>;

/** 선택한 IAU 별자리의 현재 시각(KST) 수평선 위 연결선 좌표(고도·방위각). */
export function iauLineSegments(abbr: string, at: Date, place = JEJU_CITY) {
  const segs = linesMap[abbr] ?? [];
  const out: { a: { elevation: number; azimuth: number }; b: { elevation: number; azimuth: number } }[] = [];
  for (const [[ra1, dec1], [ra2, dec2]] of segs) {
    const a = starAltAz({ ra: ra1, dec: dec1 }, place.lat, place.lon, at);
    const b = starAltAz({ ra: ra2, dec: dec2 }, place.lat, place.lon, at);
    if (a.elevation > 0 && b.elevation > 0) out.push({ a, b });
  }
  return out;
}
