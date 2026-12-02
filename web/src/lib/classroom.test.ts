import { describe, expect, it } from "vitest";
import { classTable, nicknameProblem, normalizeCode, prettyCode, skyTally, type ClassEntry } from "@/lib/classroom";

// 테스트용 기록(실제 값 아님)
const e = (nickname: string, date: string, wind: number, extra: Partial<ClassEntry> = {}): ClassEntry => ({
  nickname,
  date,
  observed_at: "",
  demo: false,
  values: { temp: null, wind, humidity: null, hallasan_temp: null, water_temp: null, moon_age: null },
  sky: null,
  feel: null,
  note: "",
  predict_wind: null,
  ...extra,
});

describe("학급 코드", () => {
  it("코드 다듬기: 소문자·하이픈 허용, 헷갈리는 글자는 안 됨", () => {
    expect(normalizeCode(" abc-def ")).toBe("ABCDEF");
    expect(normalizeCode("ABC12O")).toBeNull();
    expect(normalizeCode("ABCD")).toBeNull();
    expect(prettyCode("ABCDEF")).toBe("ABC-DEF");
  });
  it("닉네임에 개인정보를 막아요", () => {
    expect(nicknameProblem("바람돌이")).toBeNull();
    expect(nicknameProblem("")).not.toBeNull();
    expect(nicknameProblem("01012345678")).not.toBeNull();
    expect(nicknameProblem("a@b.c")).not.toBeNull();
    expect(nicknameProblem("노형동")).not.toBeNull();
  });
  it("선생님 표: 아이별 날짜 기록과 바람 예측 맞힌 수", () => {
    const list = [
      e("별", "2026-12-01", 2, { predict_wind: "more", sky: "sunny" }),
      e("별", "2026-12-02", 6),
      e("달", "2026-12-02", 6, { sky: "sunny" }),
      e("구름", "2026-12-02", 6, { sky: "overcast" }),
    ];
    const t = classTable(list);
    expect(t.dates).toEqual(["2026-12-01", "2026-12-02"]);
    expect(t.rows.map((r) => r.nickname)).toEqual(["구름", "달", "별"]);
    expect(t.rows[2]).toMatchObject({ hits: 1, checks: 1 });
    expect(skyTally(list, "2026-12-02")).toEqual([
      { emoji: "☀️", label: "맑아요", n: 1 },
      { emoji: "☁️", label: "흐려요", n: 1 },
    ]);
  });
});
