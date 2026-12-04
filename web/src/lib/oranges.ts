// 귤 모으기 보상(상점 · 결제 · 순위 없음, 이 기기 기록으로만 계산).
// 귤: 도전 1개 = 1, 탐구 노트 1일 = 1, 예측 맞힘 = +1, 7일 연속 노트마다 +3.
import { addDays } from "@/lib/diary";

export type OrangeInput = { missions: number; diaryDates: string[]; hits: number };

/** 가장 긴 연속 기록 일수(날짜 "YYYY-MM-DD") */
export function longestStreak(dates: string[]): number {
  const set = new Set(dates);
  let best = 0;
  for (const d of set) {
    if (set.has(addDays(d, -1))) continue; // 연속의 첫날만 셈
    let n = 1;
    while (set.has(addDays(d, n))) n++;
    best = Math.max(best, n);
  }
  return best;
}

export function orangeCount({ missions, diaryDates, hits }: OrangeInput): number {
  const days = new Set(diaryDates).size;
  return missions + days + hits + Math.floor(longestStreak(diaryDates) / 7) * 3;
}

export type Reward = { at: number; emoji: string; title: string; text: string; href?: string };

export const REWARDS: Reward[] = [
  { at: 5, emoji: "🎩", title: "바람귤 꾸미기 스티커", text: "모자 · 망원경 · 돋보기 스티커가 열렸어요." },
  { at: 10, emoji: "🏷️", title: "새 칭호: 바람 탐구원", text: "새싹 탐구원에서 한 단계 올라갔어요." },
  { at: 20, emoji: "🖼️", title: "도감 특별 그림 카드", text: "자연 도감에서 특별 그림 카드를 볼 수 있어요.", href: "/jeju" },
  { at: 30, emoji: "🌌", title: "친구 새 배경", text: "우주 · 바다 배경이 열렸어요." },
  { at: 50, emoji: "📜", title: "제주 미래 연구원 인증서", text: "인쇄하거나 PDF 로 저장할 수 있어요." },
];

export const opened = (n: number) => REWARDS.filter((r) => n >= r.at);
export const nextReward = (n: number) => REWARDS.find((r) => n < r.at) ?? null;
