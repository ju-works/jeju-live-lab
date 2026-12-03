import { describe, expect, it } from "vitest";
import { ENGINES, ENGINE_ORDER, ZONES, zoneOf, zoneView } from "./zones";
import { CREW } from "@/data/crew";
import { VIEWPOINTS } from "./scene";

describe("3D 누르기 → 구역 → 엔진", () => {
  it("높이로 바다 · 땅 · 한라산 꼭대기를 나눠요", () => {
    expect(zoneOf(0)).toBe("sea");
    expect(zoneOf(-20)).toBe("sea");
    expect(zoneOf(Number.NaN)).toBe("sea");
    expect(zoneOf(120)).toBe("land");
    expect(zoneOf(1399)).toBe("land");
    expect(zoneOf(1900)).toBe("hallasan");
  });
  it("바다 · 한라산은 그 시점으로, 땅은 누른 자리로", () => {
    expect(zoneView("sea")).toBe("sea");
    expect(zoneView("hallasan")).toBe("hallasan");
    expect(zoneView("land")).toBeNull();
  });
  it("엔진 세 개가 모두 있는 시점 · 5인방 · 2줄 말풍선을 써요", () => {
    expect(ENGINE_ORDER).toEqual(["energy", "space", "bio"]);
    for (const e of ENGINE_ORDER) {
      expect(VIEWPOINTS[ENGINES[e].view]).toBeDefined();
      expect(CREW[ENGINES[e].crew]).toBeDefined();
    }
    for (const z of Object.values(ZONES)) {
      expect(z.lines).toHaveLength(2);
      expect(z.engines.slice().sort()).toEqual(["bio", "energy", "space"]);
    }
  });
});
