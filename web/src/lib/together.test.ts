import { describe, expect, it } from "vitest";
import type { JejuNow } from "@/lib/now";
import { issMove, makeQuiz, numberOptions, tideMove, windMove } from "@/lib/together";

const now = {
  updated_at: "2026-12-04 11:00",
  layers: {
    coast: { place: "제주시", temp: 14.3, wind: 1.7, wind_dir: 0, humidity: 60, rain_1h: 0, pty: 0, pty_label: "없음", observed_at: "2026-12-04 11:00", source: "기상청" },
    hallasan: null,
    sea: { station: "제주", tide_cm: 200, tide_trend: "falling", tide_observed_at: "11:00", tide_predicted: [], water_temp: 18.2, water_temp_observed_at: "11:00" },
    sky: null,
    space: null,
  },
  errors: {},
} as unknown as JejuNow;

describe("짝 퀴즈", () => {
  it("보기 3개 중 하나가 정답, 작은 수부터", () => {
    expect(numberOptions(14.3, 5, "℃")).toEqual({ options: ["9.3℃", "14.3℃", "19.3℃"], answer: "14.3℃" });
    const q = makeQuiz("wind", now)!;
    expect(q.options).toContain(q.answer);
    expect(q.answer).toBe("1.7 m/s");
    expect(q.options).toEqual(["1.7 m/s", "3.7 m/s", "5.7 m/s"]); // 0 아래 보기는 안 만들어요
  });
  it("값이 없으면 문제를 만들지 않아요", () => {
    expect(makeQuiz("hallasan", now)).toBeNull();
  });
  it("밀물 · 썰물", () => {
    expect(makeQuiz("tide", now)!.answer).toContain("썰물");
  });
});

describe("몸 놀이", () => {
  it("바람 세기 · 물때 · 우주 집", () => {
    expect(windMove(1.7)!.title).toContain("살랑");
    expect(windMove(5)!.title).toContain("흔들");
    expect(windMove(9)!.title).toContain("휘청");
    expect(windMove(null)).toBeNull();
    expect(tideMove("rising")!.act).toContain("앞으로");
    expect(tideMove("falling")!.act).toContain("뒤로");
    expect(issMove({ lat: 34, lon: 127, altitude_km: 420 })!.title).toContain("손 흔들기");
    expect(issMove({ lat: -40, lon: -60, altitude_km: 420 })!.title).toContain("기다리기");
  });
});
