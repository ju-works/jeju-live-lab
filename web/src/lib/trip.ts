// 체험 날 연계(안내만, 위치 · 코스 없음): 체험 전 모둠 예측 카드 → 다녀와서 놀람 카드(그때 실시간 값) → 모둠 발표 화면.
// 정해진 카드만(자유 글 · 사진 없음). 선생님 기기에만 저장, 모둠은 번호만.
import type { JejuNow } from "@/lib/now";

export type ThemeKey = "wind" | "tide" | "sky" | "forest";
export type Card = { key: string; emoji: string; text: string };
export type Theme = { key: ThemeKey; emoji: string; name: string; question: string; predicts: Card[] };

export const THEMES: Theme[] = [
  {
    key: "wind",
    emoji: "🌬️",
    name: "바람 · 에너지",
    question: "체험하는 날 바람은 어떨까?",
    predicts: [
      { key: "calm", emoji: "🍃", text: "약할 것 같아" },
      { key: "mid", emoji: "🌬️", text: "보통일 것 같아" },
      { key: "strong", emoji: "💨", text: "셀 것 같아" },
    ],
  },
  {
    key: "tide",
    emoji: "🌊",
    name: "바다 물때",
    question: "체험하는 때 바닷물은 어떨까?",
    predicts: [
      { key: "rising", emoji: "🌊", text: "들어오고 있을 것 같아(밀물)" },
      { key: "falling", emoji: "🐚", text: "빠지고 있을 것 같아(썰물)" },
    ],
  },
  {
    key: "sky",
    emoji: "☀️",
    name: "하늘 · 우주",
    question: "체험하는 날 하늘은 어떨까?",
    predicts: [
      { key: "clear", emoji: "☀️", text: "맑을 것 같아" },
      { key: "cloudy", emoji: "⛅", text: "구름이 많을 것 같아" },
      { key: "overcast", emoji: "☁️", text: "흐릴 것 같아" },
    ],
  },
  {
    key: "forest",
    emoji: "🌲",
    name: "숲 공기 · 자연 건강",
    question: "숲은 바깥보다 어떨까?",
    predicts: [
      { key: "cool", emoji: "🧊", text: "더 시원할 것 같아" },
      { key: "same", emoji: "🟰", text: "비슷할 것 같아" },
      { key: "warm", emoji: "🔥", text: "더 따뜻할 것 같아" },
    ],
  },
];

export const SURPRISES: Card[] = [
  { key: "hit", emoji: "🎯", text: "예측이 맞았어!" },
  { key: "diff", emoji: "😮", text: "생각과 달랐어!" },
  { key: "new", emoji: "👀", text: "처음 보는 걸 봤어!" },
  { key: "why", emoji: "❓", text: "더 궁금한 게 생겼어!" },
];

/** 놀람 카드를 고르는 그 순간의 실시간 값 한 줄. 없으면 null(지어내지 않음). 숲은 실측이 없어 제주시 기온만. */
export function liveFact(theme: ThemeKey, now: JejuNow | null): string | null {
  if (!now) return null;
  const c = now.layers.coast;
  const s = now.layers.sea;
  if (theme === "wind" && c?.wind != null) return `제주시 바람 ${c.wind.toFixed(1)} m/s (기상청 ${c.observed_at})`;
  if (theme === "tide" && s?.tide_trend) return `제주 바다 ${s.tide_trend === "rising" ? "밀물" : s.tide_trend === "falling" ? "썰물" : "거의 그대로"} (국립해양조사원 ${s.tide_observed_at ?? ""})`.replace(" )", ")");
  if (theme === "sky" && c?.sky_label) return `제주시 하늘 ${c.sky_label} (기상청 ${c.observed_at})`;
  if (theme === "forest" && c?.temp != null) return `제주시 기온 ${c.temp.toFixed(1)}℃ (기상청 ${c.observed_at}) — 숲 안은 우리가 느낀 것으로 비교해요`;
  return null;
}

/** 예측이 실제와 맞았는지(값으로 채점할 수 있는 것만). 모르면 null. */
export function predictHit(theme: ThemeKey, pick: string, now: JejuNow | null): boolean | null {
  const c = now?.layers.coast;
  const s = now?.layers.sea;
  if (theme === "wind" && c?.wind != null) return pick === (c.wind < 3 ? "calm" : c.wind < 8 ? "mid" : "strong");
  if (theme === "tide" && s?.tide_trend && s.tide_trend !== "steady") return pick === s.tide_trend;
  if (theme === "sky" && c?.sky_code != null) return pick === ({ 1: "clear", 3: "cloudy", 4: "overcast" } as Record<number, string>)[c.sky_code];
  return null;
}

export type GroupCard = { group: number; predict?: string; surprise?: string; fact?: string | null; hit?: boolean | null };
export type Trip = { theme: ThemeKey; groups: GroupCard[] };

const KEY = "jll-trip-v1";
export function loadTrip(): Trip | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Trip) : null;
  } catch {
    return null;
  }
}
export function saveTrip(t: Trip | null) {
  try {
    if (t) window.localStorage.setItem(KEY, JSON.stringify(t));
    else window.localStorage.removeItem(KEY);
  } catch {
    // 저장 못 하는 브라우저는 이번 화면에서만 기억해요.
  }
}

export const newTrip = (theme: ThemeKey, groups: number): Trip => ({ theme, groups: Array.from({ length: groups }, (_, i) => ({ group: i + 1 })) });
