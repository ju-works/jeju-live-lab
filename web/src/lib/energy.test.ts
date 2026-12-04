import { describe, expect, it } from "vitest";
import { ENERGY_SITES, solarState, turbineState, windPowerRatio } from "@/lib/energy";

describe("에너지 겹", () => {
  it("풍차 상태는 지금 바람으로만", () => {
    expect(turbineState(null)).toBeNull();
    expect(turbineState(1.7)!.text).toContain("서 있어요");
    expect(turbineState(7)!.text).toContain("전기를");
    expect(turbineState(15)!.text).toContain("힘차게");
    expect(turbineState(30)!.text).toContain("멈춰요");
  });
  it("바람 2배 → 힘 8배", () => {
    expect(windPowerRatio(2)).toBe(8);
  });
  it("해 높이: 한낮은 높고 밤은 0 아래", () => {
    expect(solarState(new Date("2026-06-21T12:30:00+09:00")).elevation).toBeGreaterThan(70);
    expect(solarState(new Date("2026-12-04T23:00:00+09:00")).text).toContain("쉬어요");
  });
  it("시설 이름은 '발전 시설'로만(장소 이름 · 명소 말 없음)", () => {
    for (const s of ENERGY_SITES) expect(s.name).toMatch(/발전 시설$/);
  });
});
