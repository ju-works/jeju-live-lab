import { describe, expect, it } from "vitest";
import tle from "../../public/demo/iss_tle.json";
import { domeXY, findPasses, fists, inSunlight, kstClock, satrecOf, skyPoint } from "@/lib/passes";

// 2026-12-01 에 Where the ISS at 에서 실제로 받은 우주정거장 위치(궤도 요소와 같은 날 따로 받은 값).
const REAL = [
  { t: 1796111452, lat: -9.7074182684203, lon: -2.7133486708831, alt: 420.75389776325 },
  { t: 1796111545, lat: -4.9952757810273, lon: 0.68703428540562, alt: 419.24353266587 },
];

describe("우주 집 궤도 계산", () => {
  it("궤도 요소로 계산한 위치가 실제 관측 위치와 거의 같아요 (위도·경도 0.5도, 높이 5km 안)", () => {
    const sat = satrecOf(tle);
    for (const r of REAL) {
      const p = skyPoint(sat, new Date(r.t * 1000))!;
      expect(Math.abs(p.lat - r.lat)).toBeLessThan(0.5);
      expect(Math.abs(p.lon - r.lon)).toBeLessThan(0.5);
      expect(Math.abs(p.altitudeKm - r.alt)).toBeLessThan(5);
    }
  });

  it("하루에 제주 하늘 위로 몇 번 지나가요 (보통 4~7번)", () => {
    const passes = findPasses(tle, new Date("2026-12-01T00:00:00+09:00"), 24);
    expect(passes.length).toBeGreaterThanOrEqual(3);
    expect(passes.length).toBeLessThanOrEqual(8);
    for (const p of passes) {
      expect(p.maxElevation).toBeGreaterThan(0);
      expect(p.maxElevation).toBeLessThanOrEqual(90);
      expect(p.end.getTime()).toBeGreaterThan(p.start.getTime());
      expect(p.end.getTime() - p.start.getTime()).toBeLessThan(15 * 60 * 1000); // 한 번 지나가는 데 15분 안
      if (!p.visible) expect(p.visibleMinutes).toBe(0);
    }
  });

  it("보이는 통과는 하늘이 어두울 때만 (한낮 12~14시 사이 통과는 보이지 않음)", () => {
    const passes = findPasses(tle, new Date("2026-12-01T00:00:00+09:00"), 48);
    for (const p of passes) {
      const h = Number(kstClock(p.peak).slice(0, 2));
      if (h >= 12 && h < 14) expect(p.visible).toBe(false);
    }
  });

  it("주먹 수와 하늘 원 좌표", () => {
    expect(fists(45)).toBe(5);
    expect(fists(3)).toBe(1);
    expect(domeXY(90, 0, 100)).toEqual({ x: 0, y: -0 });
    const north = domeXY(0, 0, 100);
    expect(north.y).toBeCloseTo(-100);
    const east = domeXY(0, 90, 100);
    expect(east.x).toBeCloseTo(100);
  });

  it("햇빛·그림자: 해 쪽은 밝고, 지구 바로 뒤는 그림자", () => {
    const sun = { x: 1, y: 0, z: 0 };
    expect(inSunlight(sun, { x: 6800, y: 0, z: 0 })).toBe(true);
    expect(inSunlight(sun, { x: -6800, y: 0, z: 0 })).toBe(false);
    expect(inSunlight(sun, { x: -6800, y: 7000, z: 0 })).toBe(true);
  });

  it("실제 관측의 햇빛 여부(daylight)와 같아요", () => {
    // 위 두 위치는 Where the ISS at 이 visibility "daylight" 라고 준 시각이에요.
    const sat = satrecOf(tle);
    for (const r of REAL) expect(skyPoint(sat, new Date(r.t * 1000))!.sunlit).toBe(true);
  });

  it("한국 시각", () => {
    expect(kstClock(new Date("2026-12-01T10:42:00Z"))).toBe("19:42");
  });
});
