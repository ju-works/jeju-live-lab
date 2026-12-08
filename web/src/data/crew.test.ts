import { existsSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CREW, CREW_OF_CHAPTER, CREW_ORDER, DEFAULT_MATE, MATE_NAME_KEY, NEW_CREW, PROFILE_KEY, crewOfMission, faceImg, loadMate, saveMate } from "./crew";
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
      dispatchEvent: vi.fn(),
    });

    expect(loadMate()).toBe("cosmos");
    expect(JSON.parse(values.get(PROFILE_KEY) ?? "null")).toEqual({ crewId: "cosmos", nickname: "우주" });
    expect(values.get(MATE_NAME_KEY)).toBe("우주");
  });
  it("다른 친구를 고르면 기본 닉네임도 바꾸고 사용자 닉네임은 유지해요", () => {
    const values = new Map<string, string>([[PROFILE_KEY, JSON.stringify({ crewId: "cosmos", nickname: "우주" })]]);
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
      },
      dispatchEvent: vi.fn(),
    });

    saveMate("sumbi");
    expect(JSON.parse(values.get(PROFILE_KEY) ?? "null")).toEqual({ crewId: "sumbi", nickname: "숨비" });
    expect(values.get(MATE_NAME_KEY)).toBe("숨비");
    expect(loadMate()).toBe("sumbi");

    values.set(PROFILE_KEY, JSON.stringify({ crewId: "cosmos", nickname: "별친구" }));
    values.set(MATE_NAME_KEY, "별친구");
    saveMate("sumbi");
    expect(JSON.parse(values.get(PROFILE_KEY) ?? "null")).toEqual({ crewId: "sumbi", nickname: "별친구" });
    expect(values.get(MATE_NAME_KEY)).toBe("별친구");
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
