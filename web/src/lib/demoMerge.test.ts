import { describe, expect, it } from "vitest";
import demo from "../../public/demo/now.json";
import { fillMissingWithDemo } from "./demoMerge";
import type { JejuNow } from "./now";

describe("fillMissingWithDemo", () => {
  it("null 레이어만 데모로 채우고 정상 ISS는 유지한다", () => {
    const live = { ...demo, layers: { ...demo.layers, coast: null, sea: null, space: { iss: { ...demo.layers.space!.iss, altitude_km: 421 }, source: "live" } }, demo: undefined } as JejuNow;
    const result = fillMissingWithDemo(live, demo as JejuNow);
    expect(result.layers.coast).not.toBeNull();
    expect(result.layers.sea).not.toBeNull();
    expect(result.layers.space?.iss.altitude_km).toBe(421);
    expect(result.demo?.recorded).toBe("2026-12-01");
  });

  it("모든 실시간 레이어가 있으면 데모 표시를 붙이지 않는다", () => {
    const live = { ...demo, demo: undefined } as JejuNow;
    const result = fillMissingWithDemo(live, demo as JejuNow);
    expect(result.demo).toBeUndefined();
  });
});
