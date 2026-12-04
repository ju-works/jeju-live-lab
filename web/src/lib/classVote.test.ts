import { describe, expect, it } from "vitest";
import { windClass } from "@/components/ClassVote";

describe("학급 함께 예측 정답", () => {
  it("바람 세기 → 약 · 보통 · 셈", () => {
    expect(windClass(1.9)).toBe("calm");
    expect(windClass(3)).toBe("mid");
    expect(windClass(7.9)).toBe("mid");
    expect(windClass(8)).toBe("strong");
    expect(windClass(null)).toBeNull();
  });
});
