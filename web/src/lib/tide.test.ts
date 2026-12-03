import { describe, expect, it } from "vitest";
import { judgeTide, lowTides, tideSeries } from "@/lib/tide";

// 실제 모양처럼 하루 두 번 오르내리는 물 높이(5시 · 17시쯤 가장 낮음)
const pred = Array.from({ length: 24 }, (_, h) => ({
  at: `2026-12-01 ${String(h).padStart(2, "0")}:00`,
  tide_cm: Math.round(150 + 80 * Math.cos(((h - 11) / 12.4) * 2 * Math.PI)),
}));

describe("밀물·썰물 하루 그래프 놀이", () => {
  it("값이 없는 시간은 빼요", () => {
    const s = tideSeries([...pred.slice(0, 3), { at: "2026-12-01 03:00", tide_cm: null }]);
    expect(s.map((p) => p.h)).toEqual([0, 1, 2]);
    expect(tideSeries(null)).toEqual([]);
  });
  it("하루에 두 번 낮아져요", () => {
    expect(lowTides(tideSeries(pred)).map((p) => p.h)).toEqual([5, 17]);
  });
  it("가장 가까운 썰물과 1시간 안이면 맞힘", () => {
    const s = tideSeries(pred);
    expect(judgeTide(s, 16)).toMatchObject({ ok: true, diff: 1, low: { h: 17 } });
    expect(judgeTide(s, 11)).toMatchObject({ ok: false, diff: 6 });
    expect(judgeTide([], 3)).toBeNull();
  });
});
