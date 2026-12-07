import { existsSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CREW, CREW_OF_CHAPTER, CREW_ORDER, DEFAULT_MATE, NEW_CREW, PROFILE_KEY, crewOfMission, faceImg, loadMate } from "./crew";
import { CHAPTERS } from "./jeju";
import { ENGINES, ZONES } from "@/lib/zones";

describe("탐구 친구 12명(기존 10종 + 별이·한라)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("새 5종이 먼저, 모두 그림 파일 · 2줄 말풍선이 있어요(웹 · 앱)", () => {
    expect(NEW_CREW).toEqual(["lighthouse", "sprout", "camellia", "cosmos", "droplet"]);
    expect(CREW_ORDER).toEqual(["gyul", "lighthouse", "camellia", "sprout", "sallang", "droplet", "sumbi", "doldol", "hallasan", "cosmos", "banjjak", "byeori"]);
    expect(new Set(CREW_ORDER).size).toBe(12);
    for (const id of CREW_ORDER) {
      expect(CREW[id].lines).toHaveLength(2);
      expect(existsSync(`public${CREW[id].img}`)).toBe(true);
      expect(existsSync(`public${faceImg(id)}`)).toBe(true);
      expect(existsSync(`../app/assets/images/crew_${id}.png`)).toBe(true);
    }
  });
  it("기본 탐구 친구는 우주", () => {
    expect(DEFAULT_MATE).toBe("cosmos");
  });
  it("새 기기의 첫 탐구 친구로 우주를 저장해요", () => {
    const values = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
      },
    });

    expect(loadMate()).toBe("cosmos");
    expect(JSON.parse(values.get(PROFILE_KEY) ?? "null")).toEqual({ crewId: "cosmos" });
  });
  it("주제별 기본 안내는 새 5종", () => {
    expect(ZONES.sea.crew).toBe("lighthouse");
    expect(ZONES.hallasan.crew).toBe("sprout");
    expect(ENGINES.space.crew).toBe("cosmos");
    expect(ENGINES.energy.crew).toBe("sallang");
    expect(ENGINES.bio.crew).toBe("droplet");
    for (const c of CHAPTERS) expect(NEW_CREW).toContain(CREW_OF_CHAPTER[c.id]);
    expect(crewOfMission("s01")).toBe("cosmos");
  });
});
