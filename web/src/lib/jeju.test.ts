import { describe, expect, it } from "vitest";
import { CHAPTERS, LAYERS } from "@/data/jeju";
import { canopusSeason, chapterOfDay, chaptersByLayer, jejuLive, shadowOfOneMeter } from "@/lib/jeju";
import type { JejuNow } from "@/lib/now";
import demo from "../../public/demo/now.json";

const DATA = demo as unknown as JejuNow;
const AGES = ["k", "g12", "g34", "g5"] as const;

describe("제주 자연 교과서 데이터", () => {
  it("12장, 아이디·번호가 겹치지 않아요", () => {
    expect(CHAPTERS).toHaveLength(12);
    expect(new Set(CHAPTERS.map((c) => c.id)).size).toBe(12);
    expect(CHAPTERS.map((c) => c.no)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });
  it("모든 장에 네 연령 이야기, 활동, 출처(https)가 있어요", () => {
    for (const c of CHAPTERS) {
      for (const a of AGES) expect(c.story[a].length, `${c.id} ${a}`).toBeGreaterThan(10);
      expect(c.activity.steps.length).toBeGreaterThanOrEqual(2);
      expect(c.sources.length, c.id).toBeGreaterThan(0);
      for (const s of c.sources) expect(s.url).toMatch(/^https?:\/\//);
      expect(c.jejuFacts.length).toBeGreaterThan(0);
    }
  });
  it("연령이 낮을수록 짧아요 (유치원 70 · 1~2 90 · 3~4 130 · 5학년 170자)", () => {
    const limit = { k: 70, g12: 90, g34: 130, g5: 170 } as const;
    for (const c of CHAPTERS) for (const a of AGES) expect(c.story[a].length, `${c.id} ${a}`).toBeLessThanOrEqual(limit[a]);
  });
  it("관광 쪽 말과 상품 권유가 없어요", () => {
    const all = JSON.stringify(CHAPTERS);
    for (const w of ["명소", "포구", "가 볼 곳", "코스", "맛집", "구매", "사세요"]) expect(all).not.toContain(w);
  });
  it("모든 장이 사다리 층에 들어가요", () => {
    const groups = chaptersByLayer();
    expect(groups.reduce((n, g) => n + g.chapters.length, 0)).toBe(12);
    for (const c of CHAPTERS) expect(LAYERS.map((l) => l.id)).toContain(c.layer);
  });
});

describe("오늘 제주에서는(실제 값)", () => {
  it("실제 값으로 채워요", () => {
    expect(jejuLive("tideLow", DATA, 30)?.value).toContain("가장 낮은 물 10:00 (86cm)");
    expect(jejuLive("seaWind", DATA, 30)?.value).toContain("초속 1m");
    expect(jejuLive("hallasanCold", DATA, 30)?.value).toContain("℃");
  });
  it("값이 없으면 지어내지 않고 null", () => {
    for (const c of CHAPTERS) expect(jejuLive(c.live, null, null)).toBeNull();
  });
  it("그림자: 해 45도면 1m 막대 그림자 1m, 해가 지면 null", () => {
    expect(shadowOfOneMeter(45)).toBeCloseTo(1, 5);
    expect(shadowOfOneMeter(-3)).toBeNull();
  });
  it("노인성 계절", () => {
    expect(canopusSeason(new Date("2026-12-01T12:00:00+09:00"))).toBe(true);
    expect(canopusSeason(new Date("2026-07-01T12:00:00+09:00"))).toBe(false);
  });
  it("오늘의 한 장은 날마다 바뀌어요", () => {
    const a = chapterOfDay(new Date("2026-12-01T09:00:00+09:00"));
    const b = chapterOfDay(new Date("2026-12-02T09:00:00+09:00"));
    expect(a.id).not.toBe(b.id);
    expect(chapterOfDay(new Date("2026-12-01T23:59:00+09:00")).id).toBe(a.id);
  });
});
