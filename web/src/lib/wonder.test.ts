import { readFileSync, existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CHAPTERS } from "@/data/jeju";
import { type ContentBand } from "@/lib/ageBand";
import { ART_EXT, ART_READY, ART_SLOTS, artSlot, artSrc } from "./art";
import { askWonder, MAX_ASK, STORY_KEY, WONDER_FALLBACK, WONDERS, wonderLines } from "./wonder";

describe("궁금증 카드", () => {
  it("12장 모두 카드가 있고, 답은 도감 이야기 문장 그대로 2줄 이내", () => {
    expect(WONDERS.map((w) => w.chapter).sort()).toEqual(CHAPTERS.map((c) => c.id).sort());
    for (const w of WONDERS) {
      const ch = CHAPTERS.find((c) => c.id === w.chapter)!;
      for (const cb of ["kid", "low", "high"] as ContentBand[]) {
        const lines = wonderLines(w, cb);
        expect(lines.length).toBeGreaterThan(0);
        expect(lines.length).toBeLessThanOrEqual(2);
        for (const l of lines) {
          expect(ch.story[STORY_KEY[cb]]).toContain(l); // 새 문장을 만들지 않음
          expect(l.length).toBeLessThanOrEqual(50); // 말풍선 한 줄 길이
        }
      }
    }
    expect(WONDER_FALLBACK).toHaveLength(2);
  });
  it("짧은 질문을 낱말로 찾아요(더 긴 낱말이 이김)", () => {
    expect(askWonder("제주 돌에는 왜 구멍이 있어?")?.chapter).toBe("basalt-holes");
    expect(askWonder("돌담은 왜 안 무너져?")?.chapter).toBe("stone-wall");
    expect(askWonder("해녀는 물때를 어떻게 알아")?.chapter).toBe("haenyeo-tide");
    expect(askWonder("ISS 가 제주 위로 지나가?")?.chapter).toBe("iss-over-jeju");
    expect(askWonder("우주 집 보고 싶어")?.chapter).toBe("iss-over-jeju");
    expect(askWonder("공룡은 왜 사라졌어?")).toBeNull();
    expect(askWonder("   ")).toBeNull();
  });
  it("40자 뒤 글은 보지 않아요", () => {
    expect(askWonder(`${"가".repeat(MAX_ASK)}오름`)).toBeNull();
  });
});

describe("그림 카드 슬롯", () => {
  it("준비 목록에 없으면 주소를 만들지 않아요(404 없음)", () => {
    expect(artSrc("chapter-oreum", [])).toBeNull();
    expect(artSrc("chapter-oreum", ["chapter-oreum"])).toBe(`/art/chapter-oreum.${ART_EXT}`);
    expect(artSlot("note", "sky-rain")).toBe("note-sky-rain");
    expect(new Set(ART_SLOTS).size).toBe(ART_SLOTS.length);
  });
  it("준비된 그림은 웹 · 앱 양쪽에 파일이 있고, 목록 파일도 앱과 같아요", () => {
    for (const s of ART_READY) {
      expect(ART_SLOTS).toContain(s);
      expect(existsSync(`public/art/${s}.${ART_EXT}`)).toBe(true);
      expect(existsSync(`../app/assets/art/${s}.${ART_EXT}`)).toBe(true);
    }
    expect(JSON.parse(readFileSync("../app/assets/data/art.json", "utf8"))).toEqual(JSON.parse(readFileSync("src/data/art.json", "utf8")));
    expect(readFileSync("../app/assets/data/wonders.json", "utf8")).toBe(readFileSync("src/data/wonders.json", "utf8"));
  });
});
