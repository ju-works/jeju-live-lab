import { describe, expect, it } from "vitest";
import { breathLevel, breathName, breathToSpin, easeSpin } from "@/lib/play";

describe("후~ 불어서 풍차 돌리기", () => {
  it("작은 잡음은 0, 크게 불면 1까지", () => {
    expect(breathLevel(0.01)).toBe(0);
    expect(breathLevel(Number.NaN)).toBe(0);
    expect(breathLevel(0.135)).toBeCloseTo(0.5, 1);
    expect(breathLevel(0.9)).toBe(1);
  });
  it("입김 세기는 3D 풍차와 같은 0~8 범위로 바뀌어요", () => {
    expect(breathToSpin(0)).toBe(0);
    expect(breathToSpin(1)).toBe(8);
    expect(breathToSpin(5)).toBe(8);
  });
  it("속도는 갑자기 바뀌지 않고 따라가요", () => {
    const next = easeSpin(0, 8, 0.016);
    expect(next).toBeGreaterThan(0);
    expect(next).toBeLessThan(8);
    expect(easeSpin(8, 0, 10)).toBe(0);
  });
  it("입김 이름", () => {
    expect(breathName(0)).toBe("조용해요");
    expect(breathName(0.9)).toBe("쌩쌩 입김!");
  });
});
