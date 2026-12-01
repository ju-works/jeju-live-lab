import { describe, expect, it } from "vitest";
import { kmLabel, num, observedLabel, tideTrendLabel } from "@/lib/format";

describe("format", () => {
  it("값이 없으면 지어내지 않고 —", () => {
    expect(num(null, "℃")).toBe("—");
    expect(tideTrendLabel(null)).toBe("—");
  });
  it("기상청 시각은 그대로", () => {
    expect(observedLabel("2026-12-01 08:00")).toBe("08:00 관측");
  });
  it("우주정거장의 세계 표준시는 한국 시각으로", () => {
    expect(observedLabel("2026-12-01T00:52:10+00:00")).toBe("09:52 관측");
  });
  it("먼 거리는 100km 단위로", () => {
    expect(kmLabel(14532)).toBe("약 14,500 km");
    expect(kmLabel(432.4)).toBe("약 432 km");
  });
});
