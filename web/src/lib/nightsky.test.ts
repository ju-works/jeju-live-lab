import { describe, expect, it } from "vitest";
import { direction, isDark, moonNow, skyStars, tonightAt, visibleConstellations } from "@/lib/nightsky";

describe("오늘 밤 제주 하늘", () => {
  const night = new Date("2026-12-04T23:00:00+09:00");
  it("북극성은 늘 북쪽, 높이 ≈ 제주 위도", () => {
    const p = skyStars(night).find((s) => s.id === "polaris")!;
    expect(p.elevation).toBeGreaterThan(32);
    expect(p.elevation).toBeLessThan(35);
    expect(direction(p.azimuth)).toBe("북쪽");
  });
  it("12월 밤 11시: 오리온 · 카시오페이아는 보이고 전갈은 안 보여요", () => {
    const ids = visibleConstellations(night).map((c) => c.id);
    expect(ids).toContain("orion");
    expect(ids).toContain("cassiopeia");
    expect(ids).not.toContain("scorpius");
  });
  it("7월 밤 9시: 전갈 · 여름 대삼각형", () => {
    const ids = visibleConstellations(new Date("2026-07-15T21:00:00+09:00")).map((c) => c.id);
    expect(ids).toContain("scorpius");
    expect(ids).toContain("summer-triangle");
    expect(ids).not.toContain("orion");
  });
  it("달 · 어두움 · 저녁 시각", () => {
    const m = moonNow(night);
    expect(m.fraction).toBeGreaterThanOrEqual(0);
    expect(m.fraction).toBeLessThanOrEqual(1);
    expect(isDark(night)).toBe(true);
    expect(isDark(new Date("2026-12-04T13:00:00+09:00"))).toBe(false);
    expect(tonightAt(new Date("2026-12-04T10:00:00+09:00"), 19).toISOString()).toBe("2026-12-04T10:00:00.000Z");
  });
});
