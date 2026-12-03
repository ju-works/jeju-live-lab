// 연령 구분은 앱 전체에서 '유아 · 저학년 · 고학년' 세 가지로 통일해요.
// 데이터(미션 ages)는 예전처럼 "유치원 / 1~2학년 / 3~4학년 / 5학년"으로 두고, 화면에 보일 때만 이 셋으로 묶어요(5학년은 고학년).
import type { Age } from "@/data/missions";

export type Band = "kid" | "low" | "high";
export const BANDS: { id: Band; label: string; sub: string }[] = [
  { id: "kid", label: "유아", sub: "4~6세" },
  { id: "low", label: "저학년", sub: "1~2학년" },
  { id: "high", label: "고학년", sub: "3~5학년" },
];
export const BAND_LABEL: Record<Band, string> = { kid: "유아", low: "저학년", high: "고학년" };

export function bandOf(age: Age): Band {
  return age === "유치원" ? "kid" : age === "1~2학년" ? "low" : "high";
}

/** 미션 · 놀이의 대상 학년 목록 → "유아 · 저학년", "유아 ~ 고학년", "고학년" 같은 짧은 말 */
export function bandText(ages: readonly Age[]): string {
  const ids = BANDS.map((b) => b.id).filter((id) => ages.some((a) => bandOf(a) === id));
  if (ids.length === 0) return "";
  if (ids.length === 3) return "유아 ~ 고학년";
  return ids.map((id) => BAND_LABEL[id]).join(" · ");
}

/** 고학년 학습지 · 이야기 수준: 미션이 5학년만 대상이면 5학년, 아니면 3~4학년 수준(5학년 '한 걸음 더'는 따로 켬) */
export function highAge(ages: readonly Age[], deeper: boolean): Age {
  if (deeper && ages.includes("5학년")) return "5학년";
  return ages.includes("3~4학년") ? "3~4학년" : "5학년";
}
