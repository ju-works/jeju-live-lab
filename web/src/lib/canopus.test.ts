import { describe, expect, it } from "vitest";
import { CANOPUS, SEOGWIPO, canopusNight, maxAltitude, starAltAz } from "@/lib/canopus";

describe("노인성 보기", () => {
  it("남중할 때 서귀포에서 정남쪽 약 4도", () => {
    let top = { elevation: -90, azimuth: 0 };
    const from = new Date("2026-12-03T00:00:00+09:00").getTime();
    for (let m = 0; m < 1440; m += 2) {
      const p = starAltAz(CANOPUS, SEOGWIPO.lat, SEOGWIPO.lon, new Date(from + m * 60000));
      if (p.elevation > top.elevation) top = p;
    }
    expect(top.elevation).toBeCloseTo(maxAltitude(SEOGWIPO.lat), 1);
    expect(Math.abs(top.azimuth - 180)).toBeLessThan(2);
  });
  it("서울에서는 수평선 위로 못 올라와요", () => {
    expect(maxAltitude(37.57)).toBeLessThan(0);
    expect(maxAltitude(33.25)).toBeGreaterThan(3.5);
  });
  it("12월 초 밤에는 새벽에 보여요(어두운 하늘)", () => {
    const n = canopusNight(new Date("2026-12-03T18:00:00+09:00"));
    expect(n.track.length).toBeGreaterThan(5);
    expect(n.best!.elevation).toBeGreaterThan(3.5);
  });
  it("여름 밤에는 낮에 떠 있어서 안 보여요", () => {
    expect(canopusNight(new Date("2026-07-01T18:00:00+09:00")).track).toHaveLength(0);
  });
});
