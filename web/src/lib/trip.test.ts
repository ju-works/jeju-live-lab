import { describe, expect, it } from "vitest";
import type { JejuNow } from "@/lib/now";
import { liveFact, newTrip, predictHit } from "@/lib/trip";

const now = {
  layers: {
    coast: { wind: 9.2, temp: 12.4, sky_code: 3, sky_label: "구름많음", observed_at: "2026-12-04 11:00" },
    sea: { tide_trend: "rising", tide_observed_at: "11:00" },
  },
} as unknown as JejuNow;

describe("체험 날 카드", () => {
  it("그때 실시간 값 한 줄, 없으면 null", () => {
    expect(liveFact("wind", now)).toContain("9.2 m/s");
    expect(liveFact("tide", now)).toContain("밀물");
    expect(liveFact("sky", now)).toContain("구름많음");
    expect(liveFact("wind", null)).toBeNull();
    expect(liveFact("tide", { layers: { coast: null, sea: null } } as unknown as JejuNow)).toBeNull();
  });
  it("값으로 채점할 수 있는 것만 채점", () => {
    expect(predictHit("wind", "strong", now)).toBe(true);
    expect(predictHit("wind", "calm", now)).toBe(false);
    expect(predictHit("tide", "rising", now)).toBe(true);
    expect(predictHit("sky", "cloudy", now)).toBe(true);
    expect(predictHit("forest", "cool", now)).toBeNull(); // 숲 안 실측 없음
  });
  it("모둠 번호만", () => {
    expect(newTrip("wind", 3).groups).toEqual([{ group: 1 }, { group: 2 }, { group: 3 }]);
  });
});
