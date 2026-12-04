// 눈높이 문장 사전(data/eyelevel.json)에서 오늘 값에 맞는 카드를 골라 숫자를 채웁니다.
// AI 없이 규칙으로만 고릅니다. 값이 없으면 그 주제는 건너뛰고, 문장을 지어내지 않습니다(CLAUDE.md 10·11장).
import dictionary from "@/data/eyelevel.json";
import type { JejuNow } from "@/lib/now";
import { moonShapeName } from "@/lib/missions";
import { compassName, distanceKm, issAboveJeju, JEJU } from "@/lib/scene";

export type AgeKey = "k" | "g12" | "g34" | "g5";
export const AGES: { key: AgeKey; label: string; emoji: string }[] = [
  { key: "k", label: "유아", emoji: "🧸" },
  { key: "g12", label: "저학년", emoji: "🌱" },
  { key: "g34", label: "고학년", emoji: "🔍" },
  { key: "g5", label: "고학년 · 한 걸음 더", emoji: "📐" },
];

type Range = [number | null, number | null];
type Condition = Range | string | number;

export type Card = {
  id: string;
  topic: string;
  when: Record<string, Condition>;
  text: Record<AgeKey, string>;
  science: string;
  future: string | null;
};

export type Topic = { title: string; emoji: string; engine: "energy" | "space" | "earth" | "bio"; source: string };

export const CARDS = dictionary.cards as unknown as Card[];
export const TOPICS = dictionary.topics as unknown as Record<string, Topic>;

/** 화면에 보여 줄 순서. */
export const TOPIC_ORDER = ["wind", "windDirection", "windForecast", "sky", "rain", "temp", "sun", "daylight", "solarPower", "mountain", "tide", "seaTemp", "moon", "iss"];

/** 카드 조건에 쓰는 값(숫자·글자)과, 문장에 채울 글자. 값이 없으면 넣지 않습니다. */
export type Facts = { values: Record<string, number | string>; fill: Record<string, string> };

const round1 = (v: number) => Math.round(v * 10) / 10;
const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/** 달 나이 → 카드용 큰 구분. lib/missions.ts moonShapeName 과 같은 경계를 씁니다. */
export function moonPhaseKey(age: number): "new" | "waxing" | "full" | "waning" {
  if (age < 1.8 || age >= 27.7) return "new";
  if (age < 13.8) return "waxing";
  if (age < 15.8) return "full";
  return "waning";
}

export function factsFrom(now: JejuNow | null, sunAltitudeDeg?: number | null): Facts {
  const values: Facts["values"] = {};
  const fill: Facts["fill"] = {};
  const put = (key: string, value: number | string, text: string = String(value)) => {
    values[key] = value;
    fill[key] = text;
  };
  if (sunAltitudeDeg != null && Number.isFinite(sunAltitudeDeg)) {
    put("sunAlt", sunAltitudeDeg, String(Math.round(sunAltitudeDeg)));
    fill.sunAltAbs = String(Math.round(Math.abs(sunAltitudeDeg)));
  }
  if (!now) return { values, fill };
  const { coast, hallasan, sea, sky, space } = now.layers;

  if (coast?.wind != null) put("wind", coast.wind);
  if (coast?.wind_dir != null) {
    put("windDir", coast.wind_dir);
    fill.windDirName = compassName(coast.wind_dir);
  }
  const forecastWind = coast?.sky_next
    ?.filter((item) => item.wind != null)
    .reduce<(NonNullable<typeof coast.sky_next>)[number] | null>((best, item) => !best || (item.wind ?? -1) > (best.wind ?? -1) ? item : best, null);
  if (forecastWind?.wind != null) {
    put("windForecast", forecastWind.wind);
    fill.windForecastTime = forecastWind.time;
  }
  if (coast?.temp != null) put("temp", coast.temp);
  if (coast?.sky_code != null) put("skyCode", coast.sky_code);
  if (coast?.pty != null) put("pty", coast.pty, coast.pty_label ?? "");
  if (coast?.pty_label) fill.ptyLabel = coast.pty_label;
  if (hallasan?.temp != null) put("hallasanTemp", hallasan.temp);
  if (coast?.temp != null && hallasan?.temp != null) put("gap", round1(coast.temp - hallasan.temp), round1(coast.temp - hallasan.temp).toFixed(1));
  if (sea?.tide_trend) put("tideTrend", sea.tide_trend);
  if (sea?.tide_cm != null) fill.tide = String(Math.round(sea.tide_cm));
  if (sea?.water_temp != null) put("waterTemp", sea.water_temp);
  if (sky?.sunrise && sky?.sunset) {
    put("dayHours", round1((minutes(sky.sunset) - minutes(sky.sunrise)) / 60));
    fill.sunrise = sky.sunrise;
    fill.sunset = sky.sunset;
  }
  if (sky?.moon_age != null) {
    put("moonPhase", moonPhaseKey(sky.moon_age));
    fill.moonAge = String(sky.moon_age);
    fill.moonShape = moonShapeName(sky.moon_age);
  }
  const solar = now.observations?.jeju_solar;
  if (solar?.mj_m2 != null) put("solarPower", solar.mj_m2);
  const iss = space?.iss;
  if (iss) {
    put("issAbove", issAboveJeju(iss) ? "yes" : "no");
    const km = distanceKm(JEJU, { lat: iss.lat, lng: iss.lon });
    const rounded = km >= 1000 ? Math.round(km / 100) * 100 : Math.round(km);
    fill.issKm = `약 ${rounded.toLocaleString("ko-KR")}km`;
    fill.issAlt = String(Math.round(iss.altitude_km));
    fill.issPerSec = (iss.velocity_kmh / 3600).toFixed(1);
  }
  return { values, fill };
}

function matches(condition: Condition, value: number | string | undefined): boolean {
  if (value === undefined) return false;
  if (Array.isArray(condition)) {
    if (typeof value !== "number") return false;
    const [min, max] = condition;
    return (min == null || value >= min) && (max == null || value < max);
  }
  return condition === value;
}

/** 조건이 모두 맞는 카드. 사전이 바르면 주제마다 많아야 한 장입니다(테스트로 확인). */
export function cardFor(topic: string, facts: Facts): Card | null {
  return CARDS.find((c) => c.topic === topic && Object.entries(c.when).every(([k, cond]) => matches(cond, facts.values[k]))) ?? null;
}

/** {이름} 자리를 채웁니다. 채울 값이 하나라도 없으면 지어내지 않고 null. */
export function fillText(template: string, fill: Record<string, string>): string | null {
  let missing = false;
  const out = template.replace(/\{(\w+)\}/g, (_, key: string) => {
    if (fill[key] == null || fill[key] === "") {
      missing = true;
      return "";
    }
    return fill[key];
  });
  return missing ? null : out;
}

export type Story = { id: string; topic: string; title: string; emoji: string; engine: Topic["engine"]; source: string; text: string; science: string; future: string | null };

/** 오늘 값으로 고른 이야기 카드들(화면 순서대로). */
export function stories(now: JejuNow | null, age: AgeKey, sunAltitudeDeg?: number | null): Story[] {
  const facts = factsFrom(now, sunAltitudeDeg);
  const out: Story[] = [];
  for (const topic of TOPIC_ORDER) {
    const card = cardFor(topic, facts);
    if (!card) continue;
    const text = fillText(card.text[age], facts.fill);
    if (!text) continue;
    const t = TOPICS[topic];
    out.push({ id: card.id, topic, title: t.title, emoji: t.emoji, engine: t.engine, source: t.source, text, science: card.science, future: card.future });
  }
  return out;
}

/** 읽어 주기용: 그림 글자(이모지)를 빼고 읽습니다. */
export function speakable(text: string): string {
  return text.replace(/\p{Extended_Pictographic}️?/gu, "").replace(/\s+/g, " ").trim();
}
