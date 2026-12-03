import { describe, expect, it } from "vitest";
import { koreanNum, makeQuestion } from "./adultGate";

describe("어른 확인 문제", () => {
  it("수를 한글로 읽어요", () => {
    expect(koreanNum(17)).toBe("십칠");
    expect(koreanNum(40)).toBe("사십");
    expect(koreanNum(6)).toBe("육");
    expect(koreanNum(87)).toBe("팔십칠");
  });
  it("글로 적힌 곱셈과 답", () => {
    const q = makeQuestion(() => 0);
    expect(q).toEqual({ text: "십삼 곱하기 삼", answer: 39 });
    const r = makeQuestion(() => 0.999);
    expect(r.answer).toBe(87 * 9);
  });
});
