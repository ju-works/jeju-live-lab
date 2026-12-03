// 바다 수온 겹: 네 관측소(북 제주·성산포, 남 서귀포·모슬포)의 수온을 색으로 나란히. 관측만, 값이 없으면 비워요.
import type { JejuNow, SeaStation } from "@/lib/now";

/** 관측소 목록. 예전 자료(stations 없음)는 제주 한 곳만 씁니다. */
export function seaStations(data: JejuNow | null): SeaStation[] {
  const sea = data?.layers.sea;
  if (!sea) return [];
  if (sea.stations?.length) return sea.stations;
  return [{ code: "DT_0004", name: "제주", side: "north", lat: 33.527, lon: 126.543, water_temp: sea.water_temp, observed_at: sea.water_temp_observed_at }];
}

/** 오늘 값들 사이에서 차가울수록 파랑, 따뜻할수록 주황(차이가 작아도 눈에 보이게 상대 색). */
export function seaTempColor(t: number, lo: number, hi: number): [number, number, number] {
  const k = hi - lo < 0.5 ? 0.5 : Math.min(1, Math.max(0, (t - lo) / (hi - lo)));
  const a: [number, number, number] = [0.2, 0.45, 0.95];
  const b: [number, number, number] = [0.98, 0.5, 0.12];
  return a.map((v, i) => v + (b[i] - v) * k) as [number, number, number];
}

const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** 북쪽·남쪽 평균과 차이(남 - 북). 한쪽이라도 값이 없으면 null. */
export function northSouth(stations: SeaStation[]): { north: number; south: number; diff: number } | null {
  const pick = (side: string) => stations.filter((s) => s.side === side && s.water_temp != null).map((s) => s.water_temp!);
  const n = pick("north");
  const s = pick("south");
  if (!n.length || !s.length) return null;
  const north = avg(n);
  const south = avg(s);
  return { north, south, diff: Math.round((south - north) * 10) / 10 };
}
