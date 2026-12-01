// 화면에 보여 줄 글자 만들기. 순수 함수입니다. 값이 없으면 지어내지 않고 "—" 로 둡니다.

export function num(value: number | null | undefined, unit: string, digits = 1): string {
  if (value == null || Number.isNaN(value)) return "—";
  return `${value.toFixed(digits)}${unit}`;
}

export function tideTrendLabel(trend: "rising" | "falling" | "steady" | null | undefined): string {
  if (trend === "rising") return "밀물 (물이 들어오는 중)";
  if (trend === "falling") return "썰물 (물이 빠지는 중)";
  if (trend === "steady") return "물 높이가 거의 그대로";
  return "—";
}

/**
 * 관측 시각 → "08:00 관측". 기상청 등은 한국 시각 글자("2026-12-01 08:00")로 주고,
 * 우주정거장은 세계 표준시 ISO("2026-12-01T00:44:18+00:00")로 줍니다. ISO 는 한국 시각(+9시간)으로 바꿉니다.
 */
export function observedLabel(at: string | null | undefined): string {
  if (!at) return "";
  if (at.includes("T")) {
    const date = new Date(at);
    if (Number.isNaN(date.getTime())) return "";
    const kst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
    return `${String(kst.getUTCHours()).padStart(2, "0")}:${String(kst.getUTCMinutes()).padStart(2, "0")} 관측`;
  }
  const match = at.match(/(\d{2}):(\d{2})/);
  return match ? `${match[1]}:${match[2]} 관측` : "";
}

/** 거리(km) → 읽기 쉬운 글자. 1,000km 넘으면 100km 단위로 반올림합니다. */
export function kmLabel(km: number): string {
  const rounded = km >= 1000 ? Math.round(km / 100) * 100 : Math.round(km);
  return `약 ${rounded.toLocaleString("ko-KR")} km`;
}
