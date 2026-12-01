import { describe, expect, it } from "vitest";
import { heightAt, metersToY, terrainColor, type HeightGrid } from "@/lib/terrain";

describe("terrain", () => {
  it("한라산(약 1,950m)은 모델에서 0.5 단위쯤 — 실제의 2.5배", () => {
    expect(metersToY(1950)).toBeGreaterThan(0.5);
    expect(metersToY(1950)).toBeLessThan(0.6);
  });

  it("네 칸 사이 높이는 섞어서 읽어요", () => {
    // 2 × 2 칸: 북쪽 줄 0, 100 / 남쪽 줄 200, 300
    const grid: HeightGrid = { cols: 2, rows: 2, heights: Int16Array.from([0, 100, 200, 300]) };
    const middle = heightAt(grid, (126.08 + 127.02) / 2, (33.1 + 33.62) / 2);
    expect(middle).toBeCloseTo(150, 0);
  });

  it("바닷속은 깊을수록 어둡고, 영하면 높은 곳에 눈", () => {
    const shallow = terrainColor(-5, 0, 0.5, false);
    const deep = terrainColor(-100, 0, 0.5, false);
    expect(deep[0] + deep[1] + deep[2]).toBeLessThan(shallow[0] + shallow[1] + shallow[2]);
    const noSnow = terrainColor(1800, 0.1, 0.5, false);
    const withSnow = terrainColor(1800, 0.1, 0.5, true);
    expect(withSnow[0]).toBeGreaterThan(noSnow[0] + 0.3);
  });
});
