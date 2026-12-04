// 자연 건강 실험실(바이오 보조): 지금 실시간 값으로만 움직이는 화면 실험. 제품 · 상표 권유 없음.
import SunCalc from "suncalc";
import type { Weather } from "@/lib/now";

export type DrySpeed = "fast" | "mid" | "slow";

/** 귤 껍질이 마르는 빠르기(어림): 비가 오거나 습도가 높으면 느리고, 건조하고 따뜻하면 빨라요. 값이 없으면 null. */
export function peelDry(w: Weather | null | undefined): { speed: DrySpeed; why: string } | null {
  if (!w || w.humidity == null || w.temp == null) return null;
  const h = Math.round(w.humidity);
  const why = `지금 제주시 습도 ${h}% · 기온 ${w.temp.toFixed(1)}℃${w.pty && w.pty > 0 ? ` · ${w.pty_label ?? "비"} 내림` : ""}`;
  if ((w.pty ?? 0) > 0 || h >= 80) return { speed: "slow", why };
  if (h < 55 && w.temp >= 12) return { speed: "fast", why };
  return { speed: "mid", why };
}

export const DRY_LABEL: Record<DrySpeed, string> = { fast: "빨리 말라요", mid: "보통 빠르기로 말라요", slow: "천천히 말라요" };
/** 화면 속 빨리 감기 길이(초) — 실제 시간이 아니라 빠르기 비교용 */
export const DRY_SECONDS: Record<DrySpeed, number> = { fast: 3, mid: 5, slow: 8 };

export type GrowSpeed = "fast" | "mid" | "slow";

/** 가상 화분: 지금 기온 · 해 높이로 새싹이 자라는 빠르기(어림). 기온이 없으면 null. 해가 지면 광합성을 못 해서 느려요. */
export function plantGrow(w: Weather | null | undefined, elevation: number): { speed: GrowSpeed; why: string } | null {
  if (!w || w.temp == null) return null;
  const sun = elevation > 2 ? `해 높이 ${elevation.toFixed(0)}°` : "해가 없음";
  const why = `지금 제주시 기온 ${w.temp.toFixed(1)}℃ · ${sun}`;
  if (elevation <= 2 || w.temp < 5 || w.temp > 32) return { speed: "slow", why };
  if (w.temp >= 12 && w.temp <= 28 && elevation >= 25) return { speed: "fast", why };
  return { speed: "mid", why };
}

export const GROW_LABEL: Record<GrowSpeed, string> = { fast: "쑥쑥 자라요", mid: "조금씩 자라요", slow: "거의 안 자라요" };
/** 화면 속 새싹 크기 비율(0~1) — 실제 키가 아니라 빠르기 비교용 */
export const GROW_SIZE: Record<GrowSpeed, number> = { fast: 1, mid: 0.65, slow: 0.35 };

/** 그 시각 해 높이(도)와 그림자 길이(키의 몇 배). 해가 지면 null. */
export function shadow(at: Date, lat = 33.5, lng = 126.53): { elevation: number; ratio: number | null } {
  const elevation = (SunCalc.getPosition(at, lat, lng).altitude * 180) / Math.PI;
  return { elevation, ratio: elevation > 2 ? 1 / Math.tan((elevation * Math.PI) / 180) : null };
}
