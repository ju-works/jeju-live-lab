import { describe, expect, it } from "vitest";
import { moonOf, nearNewOrFull, nextNewOrFull } from "@/lib/moonweek";

describe("일주일 달 모양", () => {
  it("2026-12-24 무렵은 보름달, 12-09 무렵은 새달", () => {
    // 2026년 12월 보름 12-24, 새달 12-09 (천문 계산, 하루 오차 허용)
    expect(["보름달", "볼록달"]).toContain(moonOf("2026-12-24").name);
    expect(nearNewOrFull(moonOf("2026-12-24").phase)).toBe(true);
    expect(["새달", "그믐달", "초승달"]).toContain(moonOf("2026-12-09").name);
  });
  it("다음 새달·보름 날짜", () => {
    expect(nextNewOrFull("2026-12-06")).toEqual({ date: "2026-12-09", kind: "새달" });
    expect(nextNewOrFull("2026-12-12").kind).toBe("보름달");
  });
  it("월령은 0 ~ 29.5일", () => {
    const a = moonOf("2026-12-03").age;
    expect(a).toBeGreaterThanOrEqual(0);
    expect(a).toBeLessThan(29.6);
  });
});
