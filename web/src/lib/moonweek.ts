// 일주일 달 모양 × 하루 물 높이 차. 달은 계산(SunCalc), 물 높이 차는 국립해양조사원 예측 조위(서버 /sea/tide-week).
import SunCalc from "suncalc";

export type TideDay = { date: string; high_cm: number | null; low_cm: number | null; range_cm: number | null; error?: string | null };

/** 그날 정오(한국 시각)의 달: phase 0 새달 · 0.25 상현 · 0.5 보름 · 0.75 하현, age 는 월령(일). */
export function moonOf(date: string): { phase: number; age: number; name: string } {
  const phase = SunCalc.getMoonIllumination(new Date(`${date}T12:00:00+09:00`)).phase;
  const age = Math.round(phase * 29.53 * 10) / 10;
  const name =
    phase < 0.04 || phase > 0.96 ? "새달" : phase < 0.21 ? "초승달" : phase < 0.29 ? "반달(상현)" : phase < 0.46 ? "볼록달" : phase < 0.54 ? "보름달" : phase < 0.71 ? "볼록달" : phase < 0.79 ? "반달(하현)" : "그믐달";
  return { phase, age, name };
}

/** 새달·보름 무렵(앞뒤 2일쯤)인지. */
export const nearNewOrFull = (phase: number) => Math.min(phase, Math.abs(phase - 0.5), 1 - phase) < 0.07;

/** 밝은 쪽 모양(반지름 r, 가운데 0,0). 차는 달은 오른쪽, 기우는 달은 왼쪽이 밝아요(북반구). */
export function moonPath(phase: number, r: number): string {
  const c = Math.cos(2 * Math.PI * phase);
  const rx = Math.abs(c) * r;
  const waxing = phase <= 0.5;
  const first = waxing ? 1 : 0;
  const back = waxing ? (c > 0 ? 0 : 1) : c > 0 ? 1 : 0;
  return `M0 ${-r} A${r} ${r} 0 0 ${first} 0 ${r} A${rx.toFixed(2)} ${r} 0 0 ${back} 0 ${-r}Z`;
}

const gap = (phase: number) => Math.min(phase, Math.abs(phase - 0.5), 1 - phase);

/** after 다음 날부터 찾은 가장 가까운 새달·보름 날짜(정오 기준, 하루 단위)와 종류. */
export function nextNewOrFull(after: string): { date: string; kind: "새달" | "보름달" } {
  const day = (i: number) => new Date(Date.parse(`${after}T12:00:00+09:00`) + i * 86400000).toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
  let i = 1;
  while (!nearNewOrFull(moonOf(day(i)).phase) && i < 20) i++;
  while (gap(moonOf(day(i + 1)).phase) < gap(moonOf(day(i)).phase)) i++;
  const phase = moonOf(day(i)).phase;
  return { date: day(i), kind: Math.abs(phase - 0.5) < 0.25 ? "보름달" : "새달" };
}
