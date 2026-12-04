import { describe, expect, it } from "vitest";
import { longestStreak, nextReward, opened, orangeCount } from "@/lib/oranges";

describe("귤 모으기", () => {
  it("연속 일수", () => {
    expect(longestStreak(["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-05"])).toBe(3);
    expect(longestStreak([])).toBe(0);
  });
  it("도전 + 노트 일수 + 맞힘 + 7일 연속 보너스", () => {
    const week = Array.from({ length: 7 }, (_, i) => `2026-12-0${i + 1}`);
    expect(orangeCount({ missions: 2, diaryDates: week, hits: 1 })).toBe(2 + 7 + 1 + 3);
    expect(orangeCount({ missions: 0, diaryDates: ["2026-12-01", "2026-12-01"], hits: 0 })).toBe(1);
  });
  it("보상 단계", () => {
    expect(opened(4)).toHaveLength(0);
    expect(opened(10).map((r) => r.at)).toEqual([5, 10]);
    expect(nextReward(10)?.at).toBe(20);
    expect(nextReward(50)).toBeNull();
  });
});
