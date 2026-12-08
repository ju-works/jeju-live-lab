import { describe, expect, it } from "vitest";
import { bandOf, bandText, highAge, contentBandForSelection, BANDS } from "./ageBand";

describe("연령 구분과 콘텐츠 매핑", () => {
  it("Flutter와 같은 선택 ID를 쓴다", () => { expect(BANDS.map((b) => b.id)).toEqual(["all", "k", "g12", "g34", "g56"]); expect(contentBandForSelection("g56")).toBe("high"); });
  it("5학년은 고학년으로 묶어요", () => {
    expect(bandOf("유치원")).toBe("kid");
    expect(bandOf("1~2학년")).toBe("low");
    expect(bandOf("3~4학년")).toBe("high");
    expect(bandOf("5학년")).toBe("high");
  });
  it("대상 학년을 짧은 말로", () => {
    expect(bandText(["유치원", "1~2학년"])).toBe("유아 · 저학년");
    expect(bandText(["3~4학년", "5학년"])).toBe("고학년");
    expect(bandText(["유치원", "1~2학년", "3~4학년", "5학년"])).toBe("유아 ~ 고학년");
    expect(bandText([])).toBe("");
  });
  it("고학년 학습지 수준", () => {
    expect(highAge(["3~4학년", "5학년"], false)).toBe("3~4학년");
    expect(highAge(["3~4학년", "5학년"], true)).toBe("5학년");
    expect(highAge(["5학년"], false)).toBe("5학년");
  });
});
