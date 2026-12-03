import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { oceanName, project, quizChoices, whereIs, type Country } from "@/lib/globe";

const countries = (JSON.parse(readFileSync("public/geo/countries-110m.json", "utf-8")) as { c: Country[] }).c;

describe("지구본 위 우주 집", () => {
  it("나라 경계로 어느 나라 위인지 찾아요", () => {
    expect(whereIs({ lat: 36.5, lon: 127.8 }, countries)).toEqual({ name: "대한민국", land: true });
    expect(whereIs({ lat: 39, lon: -98 }, countries).name).toBe("미국");
    expect(whereIs({ lat: -25, lon: 134 }, countries).name).toBe("오스트레일리아");
  });
  it("땅이 아니면 큰 바다 이름(대략)", () => {
    expect(whereIs({ lat: 0, lon: -150 }, countries)).toEqual({ name: "태평양", land: false });
    expect(oceanName({ lat: 0, lon: -30 })).toBe("대서양");
    expect(oceanName({ lat: -20, lon: 75 })).toBe("인도양");
  });
  it("가운데 점은 원 가운데, 뒤쪽 점은 테두리에", () => {
    expect(project({ lat: 33.5, lon: 126.5 }, { lat: 33.5, lon: 126.5 }, 100)).toMatchObject({ x: 0, front: true });
    const back = project({ lat: 10, lon: -60 }, { lat: 33.5, lon: 126.5 }, 100);
    expect(back.front).toBe(false);
    expect(Math.hypot(back.x, back.y)).toBeCloseTo(100, 0);
  });
  it("퀴즈 보기는 정답을 포함한 서로 다른 3개", () => {
    for (let s = 0; s < 30; s++) {
      const c = quizChoices("태평양", s);
      expect(c).toContain("태평양");
      expect(new Set(c).size).toBe(3);
    }
  });
});
