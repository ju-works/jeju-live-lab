// 노인성(카노푸스) 보기: 별 위치(적경·적위) → 제주 하늘의 높이·방향. 순수 함수, 대기 굴절은 뺐어요(낮은 별은 실제로 0.5도쯤 더 높아 보여요).
// 별 좌표: 카노푸스 J2000 적경 6h 23m 57.1s, 적위 -52° 41′ 44″ (SIMBAD). 세차(수십 년에 0.1도 남짓)는 무시.
import SunCalc from "suncalc";

export const CANOPUS = { ra: 95.988, dec: -52.696 };
/** 서귀포(남쪽 바다가 탁 트인 곳). 제주시에서는 한라산에 가려요. */
export const SEOGWIPO = { lat: 33.25, lon: 126.56 };

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

/** 그리니치 항성시(도). */
function gmst(at: Date): number {
  const d = at.getTime() / 86400000 + 2440587.5 - 2451545.0;
  return (((280.46061837 + 360.98564736629 * d) % 360) + 360) % 360;
}

/** 별의 높이(도)와 방향(북 0, 시계 방향). */
export function starAltAz(star: { ra: number; dec: number }, lat: number, lon: number, at: Date): { elevation: number; azimuth: number } {
  const H = rad(gmst(at) + lon - star.ra);
  const [φ, δ] = [rad(lat), rad(star.dec)];
  const sinAlt = Math.sin(φ) * Math.sin(δ) + Math.cos(φ) * Math.cos(δ) * Math.cos(H);
  const az = Math.atan2(-Math.sin(H), Math.tan(δ) * Math.cos(φ) - Math.sin(φ) * Math.cos(H));
  return { elevation: deg(Math.asin(sinAlt)), azimuth: (deg(az) + 360) % 360 };
}

/** 이론상 가장 높이 뜰 때의 높이: 90 - 위도 + 적위. 서귀포 약 4도, 서울(37.6) 약 -0.3도. */
export const maxAltitude = (lat: number, dec = CANOPUS.dec) => 90 - lat + dec;

export type CanopusNight = {
  /** 하늘이 어둡고(해 -12도 아래) 별이 수평선 위에 있는 동안의 점들(10분 간격). */
  track: { at: Date; elevation: number; azimuth: number }[];
  best: { at: Date; elevation: number; azimuth: number } | null;
};

/** from 부터 24시간 동안 어두운 하늘에서 노인성이 수평선 위에 있는 때. */
export function canopusNight(from: Date, place = SEOGWIPO, stepMin = 10): CanopusNight {
  const track: CanopusNight["track"] = [];
  for (let t = 0; t <= 24 * 60; t += stepMin) {
    const at = new Date(from.getTime() + t * 60000);
    const p = starAltAz(CANOPUS, place.lat, place.lon, at);
    const sun = deg(SunCalc.getPosition(at, place.lat, place.lon).altitude);
    if (p.elevation > 0 && sun < -12) track.push({ at, ...p });
  }
  const best = track.reduce<CanopusNight["best"]>((a, b) => (!a || b.elevation > a.elevation ? b : a), null);
  return { track, best };
}
