import { describe, expect, it } from "vitest";
import { AGES, CARDS, cardFor, factsFrom, fillText, moonPhaseKey, speakable, stories, TOPIC_ORDER, TOPICS, type Facts } from "@/lib/eyeLevel";
import { moonShapeName } from "@/lib/missions";
import type { JejuNow } from "@/lib/now";

const NOW: JejuNow = {
  updated_at: "2026-12-01T10:18:00+09:00",
  layers: {
    sea: { station: "제주", tide_cm: 90, tide_trend: "falling", tide_observed_at: "2026-12-01 09:00", tide_predicted: [], water_temp: 18.6, water_temp_observed_at: null, source: "국립해양조사원" },
    coast: { place: "제주시", temp: 17.8, wind: 2.9, wind_dir: 248, humidity: 70, rain_1h: 0, pty: 0, pty_label: "없음", observed_at: "2026-12-01 10:00", source: "기상청", sky_code: 3, sky_label: "구름많음", sky_next: [{ time: "11:00", sky_code: 3, sky_label: "구름많음", wind: 4.2, wind_dir: 250 }, { time: "12:00", sky_code: 4, sky_label: "흐림", wind: 6.1, wind_dir: 260 }] },
    hallasan: { place: "한라산 정상 부근", temp: 9.3, wind: 3.4, wind_dir: 200, humidity: 90, rain_1h: 0, pty: 0, pty_label: "없음", observed_at: "2026-12-01 10:00", source: "기상청", height_m: 1947, note: "" },
    sky: { sunrise: "07:19", sunset: "17:26", moonrise: null, moonset: "12:49", moon_age: 22.2, source: "한국천문연구원" },
    space: { iss: { lat: 34.3, lon: -99.1, altitude_km: 416.8, velocity_kmh: 27600, sunlit: true, observed_at: "2026-12-01T01:18:00+00:00" }, source: "Where the ISS at" },
  },
  observations: { mountain_aws: null, jeju_solar: { place: "제주", mj_m2: 1.28, observed_at: "2026-12-01 10:00", source: "기상청 ASOS" }, gosan_uv: null },
  errors: {},
};

const EMPTY: JejuNow = { updated_at: "", layers: { sea: null, coast: null, hallasan: null, sky: null, space: null }, errors: {} };

// 주제마다 조건에 쓰는 값들을 넓게 훑어서, 어떤 값이 와도 카드가 정확히 한 장 고르는지 봅니다.
const SAMPLES: Record<string, Record<string, (number | string)[]>> = {
  wind: { wind: [0, 1.5, 3.99, 4, 7.9, 8, 13.9, 14, 30] },
  windDirection: { windDir: [0, 90, 180, 270, 359] },
  windForecast: { windForecast: [0, 3, 10, 30] },
  sky: { skyCode: [1, 3, 4] },
  rain: { pty: [1, 2, 3, 5, 6, 7] },
  temp: { temp: [-8, 0, 4.9, 5, 14.9, 15, 24.9, 25, 35] },
  mountain: { gap: [-3, -0.1, 0, 5, 12], hallasanTemp: [-10, -0.1, 0, 8] },
  tide: { tideTrend: ["rising", "falling", "steady"] },
  seaTemp: { waterTemp: [8, 14.9, 15, 21.9, 22, 29] },
  daylight: { dayHours: [9.8, 10.9, 11, 12.9, 13, 14.4] },
  solarPower: { solarPower: [0, 0.1, 1.2, 5] },
  sun: { sunAlt: [-40, -0.1, 0, 15, 29.9, 30, 80] },
  moon: { moonPhase: ["new", "waxing", "full", "waning"] },
  iss: { issAbove: ["yes", "no"] },
};

function combos(fields: Record<string, (number | string)[]>): Record<string, number | string>[] {
  return Object.entries(fields).reduce<Record<string, number | string>[]>(
    (acc, [key, list]) => acc.flatMap((c) => list.map((v) => ({ ...c, [key]: v }))),
    [{}],
  );
}

describe("눈높이 문장 사전", () => {
  it("카드 아이디가 겹치지 않고, 모든 카드의 주제가 있어요", () => {
    expect(new Set(CARDS.map((c) => c.id)).size).toBe(CARDS.length);
    for (const c of CARDS) expect(TOPICS[c.topic]).toBeDefined();
    expect(new Set(TOPIC_ORDER)).toEqual(new Set(Object.keys(TOPICS)));
  });

  it("모든 카드에 네 연령의 문장이 다 있어요", () => {
    for (const c of CARDS) for (const a of AGES) expect(c.text[a.key]?.length, `${c.id} ${a.key}`).toBeGreaterThan(5);
  });

  it("연령이 낮을수록 문장이 짧아요 (유치원 70자, 1~2학년 90자, 3~4학년 130자, 5학년 170자 이하)", () => {
    const limit = { k: 70, g12: 90, g34: 130, g5: 170 } as const;
    for (const c of CARDS) for (const a of AGES) expect(c.text[a.key].length, `${c.id} ${a.key}`).toBeLessThanOrEqual(limit[a.key]);
  });

  it("관광 쪽 말(명소·포구·가 볼 곳)과 상품 권유가 없어요", () => {
    const all = JSON.stringify(CARDS);
    for (const word of ["명소", "포구", "가 볼 곳", "화장품", "구매", "사세요"]) expect(all).not.toContain(word);
  });

  it("어떤 값이 와도 주제마다 카드가 정확히 한 장 골라져요 (빈틈·겹침 없음)", () => {
    for (const [topic, fields] of Object.entries(SAMPLES)) {
      for (const values of combos(fields)) {
        const hits = CARDS.filter((c) => c.topic === topic && Object.entries(c.when).every(([k, cond]) => {
          const v = values[k];
          if (Array.isArray(cond)) return typeof v === "number" && (cond[0] == null || v >= cond[0]) && (cond[1] == null || v < cond[1]);
          return cond === v;
        }));
        expect(hits.length, `${topic} ${JSON.stringify(values)}`).toBe(1);
      }
    }
  });

  it("비·눈이 없으면(강수 형태 0) 비 카드는 나오지 않아요", () => {
    expect(cardFor("rain", { values: { pty: 0 }, fill: {} })).toBeNull();
  });

  it("달 구분은 미션의 달 모양 이름과 같은 경계를 써요", () => {
    for (let age = 0; age < 29.6; age += 0.1) {
      const name = moonShapeName(age);
      const key = moonPhaseKey(age);
      if (name.includes("삭")) expect(key).toBe("new");
      if (name === "보름달") expect(key).toBe("full");
      if (["초승달", "상현달(오른쪽 반달)", "점점 차오르는 달"].includes(name)) expect(key).toBe("waxing");
      if (["점점 기우는 달", "하현달(왼쪽 반달)", "그믐달"].includes(name)) expect(key).toBe("waning");
    }
  });
});

describe("오늘 값으로 이야기 만들기", () => {
  it("실제 값이 문장에 그대로 들어가요", () => {
    const g34 = stories(NOW, "g34", 25);
    const byTopic = Object.fromEntries(g34.map((s) => [s.topic, s]));
    expect(byTopic.wind.id).toBe("wind.calm");
    expect(byTopic.wind.text).toContain("초속 2.9m");
    expect(byTopic.windDirection.text).toContain("248°");
    expect(byTopic.windForecast.text).toContain("12:00");
    expect(byTopic.solarPower.text).toContain("1.28MJ/㎡");
    expect(byTopic.sky.id).toBe("sky.cloudy");
    expect(byTopic.mountain.id).toBe("mountain.normal");
    expect(byTopic.mountain.text).toContain("8.5℃");
    expect(byTopic.tide.id).toBe("tide.falling");
    expect(byTopic.tide.text).toContain("90cm");
    expect(byTopic.daylight.text).toContain("10.1시간");
    expect(byTopic.moon.id).toBe("moon.waning");
    expect(byTopic.moon.text).toContain("하현달");
    expect(byTopic.sun.id).toBe("sun.low");
    expect(byTopic.iss.id).toBe("iss.away");
    expect(byTopic.rain).toBeUndefined();
  });

  it("채우지 못한 {자리}가 남은 문장은 하나도 없어요 (모든 연령)", () => {
    for (const a of AGES) for (const s of stories(NOW, a.key, -10)) expect(s.text, s.id).not.toMatch(/[{}]/);
  });

  it("데이터가 없으면 문장을 지어내지 않아요", () => {
    expect(stories(EMPTY, "g5")).toEqual([]);
    expect(stories(null, "k")).toEqual([]);
  });

  it("한 층만 받지 못하면 그 주제만 빠져요", () => {
    const noSea: JejuNow = { ...NOW, layers: { ...NOW.layers, sea: null } };
    const topics = stories(noSea, "g34").map((s) => s.topic);
    expect(topics).not.toContain("tide");
    expect(topics).not.toContain("seaTemp");
    expect(topics).toContain("wind");
  });

  it("채울 값이 하나라도 없으면 null", () => {
    expect(fillText("바람 {wind}m", { wind: "3" })).toBe("바람 3m");
    expect(fillText("바람 {wind}m, {temp}℃", { wind: "3" })).toBeNull();
  });

  it("factsFrom 은 받은 값만 담아요", () => {
    const facts: Facts = factsFrom(EMPTY);
    expect(facts.values).toEqual({});
  });

  it("읽어 주기는 그림 글자를 빼요", () => {
    expect(speakable("하늘이 맑아요! ☀️ 해님이 😆 웃어요")).toBe("하늘이 맑아요! 해님이 웃어요");
  });
});
