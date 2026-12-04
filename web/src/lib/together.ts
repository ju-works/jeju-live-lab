// 함께 노는 활동(짝 퀴즈 · 몸 놀이)의 순수 계산. 값은 모두 /now 실시간 값, 없으면 문제 · 동작을 만들지 않아요.
import type { JejuNow } from "@/lib/now";
import { issAboveJeju } from "@/lib/scene";

export type QuizKind = "wind" | "temp" | "hallasan" | "sea" | "tide";
export type Quiz = { kind: QuizKind; q: string; options: string[]; answer: string; source: string };

const fmt = (v: number, unit: string, d = 1) => `${v.toFixed(d)}${unit}`;

/** 숫자 문제 보기 3개: 정답 · 정답 ± 차이. 작은 수부터(정답 자리가 값마다 달라져요). */
export function numberOptions(v: number, gap: number, unit: string, d = 1, min = -Infinity): { options: string[]; answer: string } {
  const vals = (v - gap < min ? [v, v + gap, v + 2 * gap] : [v - gap, v, v + gap]).sort((a, b) => a - b); // 바람처럼 0 아래가 없는 값
  return { options: vals.map((x) => fmt(x, unit, d)), answer: fmt(v, unit, d) };
}

/** 오늘 값으로 문제 만들기. 값이 없으면 null(지어내지 않음). */
export function makeQuiz(kind: QuizKind, now: JejuNow): Quiz | null {
  const c = now.layers.coast;
  const h = now.layers.hallasan;
  const s = now.layers.sea;
  if (kind === "wind" && c?.wind != null) return { kind, q: "지금 제주시 바람은 얼마나 셀까?", ...numberOptions(c.wind, Math.max(2, Math.round(c.wind * 0.6)), " m/s", 1, 0), source: `${c.source} ${c.observed_at}` };
  if (kind === "temp" && c?.temp != null) return { kind, q: "지금 제주시 기온은 몇 도일까?", ...numberOptions(c.temp, 5, "℃"), source: `${c.source} ${c.observed_at}` };
  if (kind === "hallasan" && h?.temp != null) return { kind, q: "지금 한라산 높은 곳 기온은 몇 도일까?", ...numberOptions(h.temp, 6, "℃"), source: `${h.source} ${h.observed_at}` };
  if (kind === "sea" && s?.water_temp != null) return { kind, q: "지금 제주 바다 물 온도는 몇 도일까?", ...numberOptions(s.water_temp, 4, "℃"), source: `국립해양조사원 ${s.water_temp_observed_at ?? ""}`.trim() };
  if (kind === "tide" && s?.tide_trend) {
    const answer = s.tide_trend === "rising" ? "밀물(물이 들어와요)" : s.tide_trend === "falling" ? "썰물(물이 빠져요)" : "멈춤(거의 그대로)";
    return { kind, q: "지금 제주 바다는 밀물일까, 썰물일까?", options: ["밀물(물이 들어와요)", "썰물(물이 빠져요)", "멈춤(거의 그대로)"], answer, source: `국립해양조사원 ${s.tide_observed_at ?? ""}`.trim() };
  }
  return null;
}

export const QUIZ_KINDS: { kind: QuizKind; label: string; emoji: string }[] = [
  { kind: "wind", label: "바람", emoji: "🌬️" },
  { kind: "temp", label: "기온", emoji: "🌡️" },
  { kind: "hallasan", label: "한라산", emoji: "⛰️" },
  { kind: "sea", label: "바다 물 온도", emoji: "🌊" },
  { kind: "tide", label: "밀물 · 썰물", emoji: "🐚" },
];

// ── 몸 놀이 ──
export type Move = { emoji: string; title: string; act: string; why: string };

export function windMove(wind: number | null | undefined): Move | null {
  if (wind == null) return null;
  if (wind < 3) return { emoji: "🌿", title: "살랑살랑 나무", act: "손가락만 살짝살짝 흔들어요", why: `지금 바람 ${fmt(wind, " m/s")} · 약해요` };
  if (wind < 8) return { emoji: "🌳", title: "흔들흔들 나무", act: "두 팔을 크게 좌우로 흔들어요", why: `지금 바람 ${fmt(wind, " m/s")} · 보통이에요` };
  return { emoji: "🌪️", title: "휘청휘청 나무", act: "온몸으로 크게 휘청! 발은 꼭 붙여요", why: `지금 바람 ${fmt(wind, " m/s")} · 세요` };
}

export function tideMove(trend: "rising" | "falling" | "steady" | null | undefined): Move | null {
  if (!trend) return null;
  if (trend === "rising") return { emoji: "🌊", title: "밀물 걸음", act: "앞으로 세 걸음 성큼성큼", why: "지금 바닷물이 들어오고 있어요" };
  if (trend === "falling") return { emoji: "🐚", title: "썰물 걸음", act: "뒤로 세 걸음 살금살금", why: "지금 바닷물이 빠지고 있어요" };
  return { emoji: "⏸️", title: "물때 멈춤", act: "제자리에서 얼음!", why: "지금 바닷물이 거의 그대로예요" };
}

export function issMove(iss: { lat: number; lon: number; altitude_km: number } | null | undefined): Move | null {
  if (!iss) return null;
  if (issAboveJeju(iss)) return { emoji: "🛰️", title: "우주 집에 손 흔들기", act: "하늘을 보고 두 손을 크게 흔들어요!", why: `지금 우주 집이 제주 하늘 가까이(${Math.round(iss.altitude_km)} km 위)` };
  return { emoji: "🙌", title: "우주 집 기다리기", act: "두 손을 모으고 쉿, 기다려요", why: "지금 우주 집은 먼 곳 하늘을 지나고 있어요" };
}
