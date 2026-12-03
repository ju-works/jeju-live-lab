import { describe, expect, it } from "vitest";
import type { JejuNow } from "@/lib/now";
import { buildQuests, finishLine, pickRound } from "@/lib/quest";

const base = (): JejuNow => ({
  updated_at: "2026-12-01 10:00",
  errors: {},
  layers: {
    coast: { place: "제주시", temp: 18, wind: 1, wind_dir: 0, humidity: 50, rain_1h: 0, pty: 0, pty_label: "없음", observed_at: "2026-12-01 10:00", source: "기상청" },
    hallasan: { place: "한라산", temp: 6.3, wind: 5, wind_dir: 0, humidity: 50, rain_1h: 0, pty: 0, pty_label: "없음", observed_at: "2026-12-01 10:00", source: "기상청", height_m: 1947, note: "" },
    sea: { station: "제주", tide_cm: 120, tide_trend: "falling", tide_observed_at: "2026-12-01 10:00", tide_predicted: [], water_temp: null, water_temp_observed_at: null, source: "국립해양조사원" },
    sky: null,
    space: { iss: { lat: 0, lon: 0, altitude_km: 417, velocity_kmh: 27600, sunlit: true, observed_at: "2026-12-01 10:00" }, source: "x" },
  },
});

describe("오늘의 탐구 한 판", () => {
  it("실제 값으로 정답을 정해요", () => {
    const q = buildQuests(base());
    expect(q.map((x) => x.id).slice(0, 4)).toEqual(["cold", "windmill", "tide", "iss"]);
    expect(q.find((x) => x.id === "issSpeed")?.answer).toBe("bullet");
    expect(q.find((x) => x.id === "hallaWind")?.answer).toBe("halla"); // 5m > 1m
    expect(q[0].answer).toBe("halla"); // 한라산이 11.7℃ 더 추움
    expect(q[0].wow).toContain("11.7");
    expect(q[1].answer).toBe("no"); // 초속 1m < 3m
    expect(q[2].answer).toBe("falling");
    expect(q[3].answer).toBe("200"); // 417km / 1947m ≈ 214배
  });

  it("값이 없으면 그 문제를 만들지 않아요(지어내지 않음)", () => {
    const d = base();
    d.layers.hallasan = null;
    d.layers.sea = null;
    const ids = buildQuests(d).map((x) => x.id);
    expect(ids).toEqual(["windmill", "issSpeed"]);
    expect(buildQuests(null)).toEqual([]);
  });

  it("기온 차이가 0.5℃ 안이면 '똑같아'가 정답", () => {
    const d = base();
    d.layers.hallasan!.temp = 17.8;
    expect(buildQuests(d)[0].answer).toBe("same");
  });

  it("한 판은 3문제, 마무리 말은 틀려도 칭찬", () => {
    const mixed = pickRound(buildQuests(base()));
    expect(mixed).toHaveLength(3);
    expect(new Set(mixed.map((x) => x.topic)).size).toBe(3); // 주제가 골고루
    expect(pickRound(buildQuests(base()), 3, "우주").every((x) => x.topic === "우주")).toBe(true);
    expect(finishLine(0, 3)).toContain("배웠어요");
    expect(finishLine(3, 3)).toContain("모두");
    expect(finishLine(0, 0)).toContain("선생님");
  });

  it("달 모양 · 낮 길이는 천문 값으로", () => {
    const d = base();
    d.layers.sky = { sunrise: "07:19", sunset: "17:26", moonrise: null, moonset: null, moon_age: 14.6, source: "한국천문연구원" };
    const q = buildQuests(d);
    expect(q.find((x) => x.id === "moon")?.answer).toBe("full");
    expect(q.find((x) => x.id === "daylight")?.answer).toBe("short"); // 약 10.1시간
    d.layers.sky.moon_age = 0.5; // 거의 안 보이는 달은 문제로 안 냄
    expect(buildQuests(d).some((x) => x.id === "moon")).toBe(false);
  });

  it("질문은 2줄 이내", () => {
    for (const q of buildQuests(base())) expect(q.ask.split("\n").length).toBeLessThanOrEqual(2);
  });
});
