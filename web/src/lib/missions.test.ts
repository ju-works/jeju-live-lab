import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MISSIONS } from "@/data/missions";
import { daylightHours, liveAnswer, moonShapeName, windFriend } from "@/lib/missions";
import type { JejuNow } from "@/lib/now";

const NOW: JejuNow = {
  updated_at: "2026-12-01T10:18:00+09:00",
  layers: {
    sea: { station: "제주", tide_cm: 90, tide_trend: "falling", tide_observed_at: "2026-12-01 09:00", tide_predicted: [], water_temp: 18.6, water_temp_observed_at: null, source: "국립해양조사원" },
    coast: { place: "제주시", temp: 17.8, wind: 2.9, wind_dir: 248, humidity: 70, rain_1h: 0, pty: 0, pty_label: "없음", observed_at: "2026-12-01 10:00", source: "기상청", sky_code: 3, sky_label: "구름많음" },
    hallasan: { place: "한라산 정상 부근", temp: 9.3, wind: 3.4, wind_dir: 200, humidity: 90, rain_1h: 0, pty: 0, pty_label: "없음", observed_at: "2026-12-01 10:00", source: "기상청", height_m: 1947, note: "" },
    sky: { sunrise: "07:19", sunset: "17:26", moonrise: null, moonset: "12:49", moon_age: 22.2, source: "한국천문연구원" },
    space: { iss: { lat: 34.3, lon: -99.1, altitude_km: 416.8, velocity_kmh: 27600, sunlit: true, observed_at: "2026-12-01T01:18:00+00:00" }, source: "Where the ISS at" },
  },
  errors: {},
};

describe("샘플 미션 데이터", () => {
  it("20개, 아이디가 겹치지 않고, 그림 파일이 모두 있어요", () => {
    expect(MISSIONS).toHaveLength(20);
    expect(new Set(MISSIONS.map((m) => m.id)).size).toBe(20);
    for (const m of MISSIONS) expect(existsSync(`public${m.image}`)).toBe(true);
  });
  it("모두 샘플 표시가 있어요", () => {
    expect(MISSIONS.every((m) => m.sample)).toBe(true);
  });
});

describe("오늘의 정답(실제 데이터)", () => {
  it("바람·달·낮 길이", () => {
    expect(windFriend(2.9)).toContain("살랑");
    expect(windFriend(9)).toContain("쌩쌩");
    expect(moonShapeName(22.2)).toContain("하현");
    expect(moonShapeName(15)).toBe("보름달");
    expect(daylightHours("07:19", "17:26")).toBe(10.1);
  });
  it("관측값으로 답을 만들어요", () => {
    expect(liveAnswer("turbineSpinning", NOW)).toContain("거의 멈춰");
    expect(liveAnswer("hallasanGap", NOW)).toContain("8.5℃ 차이");
    expect(liveAnswer("tideTrend", NOW)).toContain("썰물");
    expect(liveAnswer("moonrise", NOW)).toContain("뜨지 않는");
    expect(liveAnswer("windDirection", NOW)).toContain("서남서");
  });
  it("데이터가 없으면 지어내지 않아요", () => {
    expect(liveAnswer("windSpeed", null)).toBeNull();
    expect(liveAnswer("none", NOW)).toBeNull();
    const noSea = { ...NOW, layers: { ...NOW.layers, sea: null } };
    expect(liveAnswer("tideTrend", noSea)).toBeNull();
  });
});
