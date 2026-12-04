// 물방울 여행(제주 지하수): 한라산 → 중산간 → 해안 → 바다. 값은 /now 실시간 비 · 습도만(지하수위 실시간 공식 자료가 없어 안 씀).
// 과학 설명은 정해진 문장(지어내는 수치 없음). 상표 이름 안 씀.
import type { JejuNow, Weather } from "@/lib/now";

export type WaterStep = { id: "mountain" | "midland" | "coast" | "sea"; emoji: string; name: string; height: string; text: string; live: string | null };

/** 한 관측소의 지금 비 한 줄. 값이 없으면 null. */
export function rainLine(w: Weather | null | undefined, label: string): string | null {
  if (!w) return null;
  const parts: string[] = [];
  if (w.pty != null) parts.push(w.pty > 0 ? `${w.pty_label ?? "비"} 내려요` : "비 · 눈 없음");
  if (w.rain_1h != null) parts.push(`1시간 비 ${w.rain_1h.toFixed(1)} mm`);
  if (w.humidity != null) parts.push(`습도 ${Math.round(w.humidity)}%`);
  return parts.length ? `${label} 지금: ${parts.join(" · ")} (${w.source} ${w.observed_at})` : null;
}

export function waterSteps(now: JejuNow | null): WaterStep[] {
  const h = now?.layers.hallasan;
  const c = now?.layers.coast;
  return [
    { id: "mountain", emoji: "⛰️", name: "한라산", height: "약 1,900m", text: "비와 눈이 가장 많이 내리는 곳이에요. 물방울 여행의 출발!", live: rainLine(h, "한라산") },
    { id: "midland", emoji: "🪨", name: "중산간", height: "약 200~600m", text: "구멍 숭숭 현무암 · 숨골 · 송이 사이로 물이 쏙 스며들어요. 그래서 냇물이 금방 말라요.", live: null },
    { id: "coast", emoji: "💧", name: "해안 마을", height: "약 0~100m", text: "땅속에서 오래 걸러진 물이 바닷가에서 퐁퐁 솟아요. 이것이 용천수예요.", live: rainLine(c, "제주시") },
    { id: "sea", emoji: "🌊", name: "바다", height: "0m", text: "땅속 민물이 바다와 만나요. 지하수를 너무 많이 쓰면 바닷물이 땅속으로 스며들 수 있어요.", live: null },
  ];
}

export const PREDICT = {
  q: "비가 많이 와도 제주 냇물은 왜 금방 마를까?",
  options: [
    { key: "sun", text: "햇볕이 금방 말려서" },
    { key: "soak", text: "땅속으로 쏙 스며들어서" },
    { key: "sea", text: "바다로 다 흘러가서" },
  ],
  answer: "soak",
  name: "스며들기",
} as const;
