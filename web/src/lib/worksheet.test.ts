import { describe, expect, it } from "vitest";
import { MISSIONS } from "@/data/missions";
import type { JejuNow } from "@/lib/now";
import { CHAPTERS } from "@/data/jeju";
import { buildChapterWorksheet, buildWorksheet, observationRows, outdoorNote } from "@/lib/worksheet";
import demo from "../../public/demo/now.json";

const DATA = demo as unknown as JejuNow;

describe("학습지", () => {
  it("관찰 칸에 오늘 실제 값이 들어가요", () => {
    const rows = observationRows(DATA);
    expect(rows.find((r) => r.label === "제주시 바람")?.value).toBe("1.0 m/s");
    expect(rows.find((r) => r.label === "제주항 물 높이")?.value).toContain("90 cm");
  });
  it("값이 없으면 지어내지 않고 빈칸(______)", () => {
    const rows = observationRows(null);
    expect(rows.every((r) => r.value === "______")).toBe(true);
  });
  it("미션마다 학습지가 만들어지고, 데모 데이터면 표시돼요", () => {
    for (const m of MISSIONS) {
      const ws = buildWorksheet(m, m.ages[0], DATA, 30);
      expect(ws.question).toBe(m.question);
      expect(ws.demo).toBe(true);
      expect(ws.reading.join("")).not.toMatch(/[{}]/);
    }
  });
  it("바깥 관찰 참고: 비·강풍일 때 안에서 관찰 추천", () => {
    const rainy = { ...DATA, layers: { ...DATA.layers, coast: { ...DATA.layers.coast!, pty: 1, pty_label: "비" } } };
    expect(outdoorNote(rainy)).toContain("비");
    const windy = { ...DATA, layers: { ...DATA.layers, coast: { ...DATA.layers.coast!, wind: 15 } } };
    expect(outdoorNote(windy)).toContain("강풍");
    expect(outdoorNote(null)).toBeNull();
  });
});

describe("제주 교과서 학습지", () => {
  it("12장 모두 학습지가 되고, 이야기와 제주 사실이 들어가요", () => {
    for (const c of CHAPTERS) {
      const ws = buildChapterWorksheet(c, "3~4학년", DATA, 30);
      expect(ws.question).toBe(c.question);
      expect(ws.reading[0]).toBe(c.story.g34);
      expect(ws.reading.length).toBe(1 + c.jejuFacts.length);
    }
  });
});
