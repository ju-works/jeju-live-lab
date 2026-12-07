import type { Age } from "@/data/missions";

export type Band = "all" | "k" | "g12" | "g34" | "g56";
export type ContentBand = "kid" | "low" | "high";
export const BANDS: { id: Band; label: string; sub: string }[] = [
  { id: "all", label: "전체 연령", sub: "모든 학년" },
  { id: "k", label: "유아", sub: "4~6세" },
  { id: "g12", label: "저학년", sub: "1~2학년" },
  { id: "g34", label: "고학년", sub: "3~4학년" },
  { id: "g56", label: "고학년 · 한 걸음 더", sub: "5학년" },
];
export const BAND_LABEL: Record<Band, string> = Object.fromEntries(BANDS.map(({ id, label }) => [id, label])) as Record<Band, string>;
export const CONTENT_BAND_LABEL: Record<ContentBand, string> = { kid: "유아", low: "저학년", high: "고학년" };
export function bandOf(age: Age): ContentBand {
  return age === "유치원" ? "kid" : age === "1~2학년" ? "low" : "high";
}
export function contentBandForSelection(band: Band): ContentBand | "all" {
  if (band === "all") return "all";
  return band === "k" ? "kid" : band === "g12" ? "low" : "high";
}
export function bandText(ages: readonly Age[]): string {
  const ids = (["kid", "low", "high"] as const).filter((id) => ages.some((a) => bandOf(a) === id));
  if (!ids.length) return "";
  if (ids.length === 3) return "유아 ~ 고학년";
  return ids.map((id) => CONTENT_BAND_LABEL[id]).join(" · ");
}
export function highAge(ages: readonly Age[], deeper: boolean): Age {
  if (deeper && ages.includes("5학년")) return "5학년";
  return ages.includes("3~4학년") ? "3~4학년" : "5학년";
}
