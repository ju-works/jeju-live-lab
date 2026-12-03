import { describe, expect, it } from "vitest";
import type { SeaStation } from "@/lib/now";
import { northSouth, seaTempColor } from "@/lib/seatemp";

const st = (name: string, side: "north" | "south", t: number | null): SeaStation => ({ code: name, name, side, lat: 0, lon: 0, water_temp: t, observed_at: null });

describe("바다 수온 북·남 비교", () => {
  it("평균과 차이(남 - 북)", () => {
    expect(northSouth([st("제주", "north", 16), st("성산포", "north", 15), st("서귀포", "south", 18), st("모슬포", "south", null)])).toEqual({ north: 15.5, south: 18, diff: 2.5 });
  });
  it("한쪽 값이 없으면 비교하지 않아요", () => {
    expect(northSouth([st("제주", "north", 16), st("서귀포", "south", null)])).toBeNull();
  });
  it("차가우면 파랑, 따뜻하면 주황", () => {
    expect(seaTempColor(15, 15, 18)[2]).toBeGreaterThan(0.9);
    expect(seaTempColor(18, 15, 18)[0]).toBeGreaterThan(0.9);
  });
});
