// 나만의 데이터 일기 (핵심 혁신 4). 매일 한 번, 오늘의 제주 값을 자동으로 적고 아이가 하늘·느낌·내일 예측을 더합니다.
// 일주일이 모이면 그래프로 보고 스스로 규칙을 찾습니다. 순수 함수만 두고, 저장은 아래 loadDiary/saveDiary 에서만 합니다.
// 개인정보: 이름·위치를 적지 않습니다. 이 기기(브라우저)에만 저장하고, 학급 코드에 낼 때만 서버로 보냅니다.
import type { ContentBand } from "@/lib/ageBand";
import type { JejuNow } from "@/lib/now";

export const SKY_CHOICES = [
  { key: "sunny", emoji: "☀️", label: "맑아요" },
  { key: "cloudy", emoji: "⛅", label: "구름 조금" },
  { key: "overcast", emoji: "☁️", label: "흐려요" },
  { key: "rain", emoji: "🌧️", label: "비가 와요" },
  { key: "snow", emoji: "🌨️", label: "눈이 와요" },
] as const;
export type SkyKey = (typeof SKY_CHOICES)[number]["key"];

export const FEEL_CHOICES = [
  { key: "cold", emoji: "🥶", label: "추워요" },
  { key: "cool", emoji: "🙂", label: "선선해요" },
  { key: "warm", emoji: "😊", label: "따뜻해요" },
  { key: "hot", emoji: "🥵", label: "더워요" },
] as const;
export type FeelKey = (typeof FEEL_CHOICES)[number]["key"];

export const PREDICT_CHOICES = [
  { key: "more", label: "더 셀 거예요" },
  { key: "same", label: "비슷할 거예요" },
  { key: "less", label: "더 약할 거예요" },
] as const;
export type PredictKey = (typeof PREDICT_CHOICES)[number]["key"];

/** 일기에 자동으로 적는 오늘 값. 받지 못한 값은 null 로 둡니다(지어내지 않음). */
export type DiaryValues = {
  temp: number | null; // 제주시 기온 ℃
  wind: number | null; // 제주시 풍속 m/s
  humidity: number | null; // 습도 %
  hallasan_temp: number | null; // 한라산(윗세오름) 기온 ℃
  water_temp: number | null; // 바다 수온 ℃
  moon_age: number | null; // 달의 나이(일)
};

export type DiaryEntry = {
  date: string; // 한국 날짜 "2026-12-02"
  observed_at: string; // 값을 관측한 시각 글자(출처 그대로)
  demo: boolean; // 데모 데이터로 적었는지
  values: DiaryValues;
  sky: SkyKey | null;
  feel: FeelKey | null;
  note: string; // 한 줄 생각(최대 NOTE_MAX 글자)
  predict_wind: PredictKey | null; // 내일 바람 예측
};

export const NOTE_MAX = 60;
export const KEEP_DAYS = 60;

export const VALUE_META: { key: keyof DiaryValues; label: string; unit: string; color: string; digits: number }[] = [
  { key: "temp", label: "제주시 기온", unit: "℃", color: "var(--color-energy)", digits: 1 },
  { key: "wind", label: "바람 세기", unit: "m/s", color: "var(--color-land)", digits: 1 },
  { key: "humidity", label: "습도", unit: "%", color: "var(--color-sea)", digits: 0 },
  { key: "hallasan_temp", label: "한라산 기온", unit: "℃", color: "var(--color-land)", digits: 1 },
  { key: "water_temp", label: "바다 수온", unit: "℃", color: "var(--color-sea)", digits: 1 },
  { key: "moon_age", label: "달의 나이", unit: "일", color: "var(--color-space)", digits: 1 },
];

/** 한국 날짜 "YYYY-MM-DD". */
export function kstDate(at: Date): string {
  const kst = new Date(at.getTime() + 9 * 60 * 60 * 1000);
  return kst.toISOString().slice(0, 10);
}

/** 날짜 글자에 n일 더하기. */
export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** "2026-12-02" → "12/2(수)" */
export function shortDate(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  const days = "일월화수목금토";
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}(${days[d.getUTCDay()]})`;
}

/** 서버 값에서 일기에 적을 값만 고릅니다. */
export function valuesFromNow(now: JejuNow): DiaryValues {
  const { coast, hallasan, sea, sky } = now.layers;
  return {
    temp: coast?.temp ?? null,
    wind: coast?.wind ?? null,
    humidity: coast?.humidity ?? null,
    hallasan_temp: hallasan?.temp ?? null,
    water_temp: sea?.water_temp ?? null,
    moon_age: sky?.moon_age ?? null,
  };
}

/**
 * 오늘 일기의 날짜. 진짜 데이터면 지금 한국 날짜, 데모 데이터면 그 데이터를 받은 날짜를 씁니다
 * (데모 값을 오늘 값처럼 적지 않기 위해서).
 */
export function entryDate(now: JejuNow, at: Date): string {
  if (now.demo) {
    const match = (now.demo.recorded ?? "").match(/\d{4}-\d{2}-\d{2}/) ?? now.updated_at.match(/\d{4}-\d{2}-\d{2}/);
    if (match) return match[0];
  }
  return kstDate(at);
}

export function makeEntry(
  now: JejuNow,
  at: Date,
  pick: { sky: SkyKey | null; feel: FeelKey | null; note: string; predict_wind: PredictKey | null },
): DiaryEntry {
  return {
    date: entryDate(now, at),
    observed_at: now.layers.coast?.observed_at ?? now.updated_at,
    demo: Boolean(now.demo),
    values: valuesFromNow(now),
    sky: pick.sky,
    feel: pick.feel,
    note: pick.note.trim().slice(0, NOTE_MAX),
    predict_wind: pick.predict_wind,
  };
}

/** 같은 날짜는 하나만(새로 적은 것으로 바꿈). 날짜순으로 정리하고 오래된 것은 KEEP_DAYS 개까지만 둡니다. */
export function upsertEntry(list: DiaryEntry[], entry: DiaryEntry): DiaryEntry[] {
  const next = list.filter((e) => e.date !== entry.date).concat(entry);
  next.sort((a, b) => a.date.localeCompare(b.date));
  return next.slice(-KEEP_DAYS);
}

export function removeEntry(list: DiaryEntry[], date: string): DiaryEntry[] {
  return list.filter((e) => e.date !== date);
}

/** endDate 까지 7일. 기록이 없는 날은 null (빈칸으로 그림). */
export function weekSeries(list: DiaryEntry[], key: keyof DiaryValues, endDate: string): { date: string; v: number | null }[] {
  const byDate = new Map(list.map((e) => [e.date, e]));
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(endDate, i - 6);
    return { date, v: byDate.get(date)?.values[key] ?? null };
  });
}

export type PredictCheck = { date: string; predicted: PredictKey; result: PredictKey; wind_before: number; wind_after: number; hit: boolean };

/** 바람 차이가 이것보다 작으면 "비슷해요"로 봅니다. */
export const SAME_WIND = 1;

/** 어제 한 "내일 바람" 예측을 다음 날 실제 값으로 채점합니다(자연이 채점). 바로 다음 날 기록이 있을 때만. */
export function checkPredictions(list: DiaryEntry[]): PredictCheck[] {
  const byDate = new Map(list.map((e) => [e.date, e]));
  const out: PredictCheck[] = [];
  for (const e of list) {
    const next = byDate.get(addDays(e.date, 1));
    if (!e.predict_wind || !next || e.values.wind == null || next.values.wind == null) continue;
    const diff = next.values.wind - e.values.wind;
    const result: PredictKey = Math.abs(diff) < SAME_WIND ? "same" : diff > 0 ? "more" : "less";
    out.push({ date: next.date, predicted: e.predict_wind, result, wind_before: e.values.wind, wind_after: next.values.wind, hit: result === e.predict_wind });
  }
  return out;
}

/**
 * 규칙 찾기 도우미. 결론을 알려 주지 않고, 기록에서 실제로 보이는 사실을 짚고 질문을 던집니다.
 * 기록이 적으면 아무것도 말하지 않습니다(3일 이상).
 */
export function findClues(list: DiaryEntry[]): string[] {
  const clues: string[] = [];
  if (list.length < 3) return clues;

  const extreme = (key: keyof DiaryValues, pickMax: boolean) => {
    const withV = list.filter((e) => e.values[key] != null);
    if (withV.length < 3) return null;
    return withV.reduce((best, e) => ((pickMax ? e.values[key]! > best.values[key]! : e.values[key]! < best.values[key]!) ? e : best));
  };

  const windy = extreme("wind", true);
  if (windy) {
    const sky = SKY_CHOICES.find((s) => s.key === windy.sky);
    clues.push(
      `바람이 가장 셌던 날은 ${shortDate(windy.date)}, ${windy.values.wind!.toFixed(1)} m/s 였어요.` +
        (sky ? ` 그날 하늘은 ${sky.emoji} ${sky.label}라고 적었어요. 바람이 센 날 하늘은 늘 그럴까요?` : " 그날 하늘은 어땠나요?"),
    );
  }

  const warm = extreme("temp", true);
  const cold = extreme("temp", false);
  if (warm && cold && warm.date !== cold.date) {
    clues.push(
      `가장 따뜻한 날(${shortDate(warm.date)}, ${warm.values.temp!.toFixed(1)}℃)과 가장 추운 날(${shortDate(cold.date)}, ${cold.values.temp!.toFixed(1)}℃)은 ${(warm.values.temp! - cold.values.temp!).toFixed(1)}℃ 차이가 나요. 내 느낌 기록과 맞나요?`,
    );
  }

  const both = list.filter((e) => e.values.temp != null && e.values.hallasan_temp != null);
  if (both.length >= 3) {
    const colder = both.filter((e) => e.values.hallasan_temp! < e.values.temp!).length;
    clues.push(`${both.length}일 중 ${colder}일은 한라산이 제주시보다 추웠어요. 왜 높은 곳이 더 추울까요?`);
  }

  const moons = list.filter((e) => e.values.moon_age != null);
  if (moons.length >= 3) {
    const first = moons[0];
    const last = moons[moons.length - 1];
    const days = (Date.parse(last.date) - Date.parse(first.date)) / 86400000;
    if (days > 0) {
      clues.push(`달의 나이는 ${days}일 동안 ${first.values.moon_age!.toFixed(1)}일에서 ${last.values.moon_age!.toFixed(1)}일로 바뀌었어요. 하루에 얼마씩 바뀌나요? 다음 보름달은 언제일까요?`);
    }
  }

  const water = list.filter((e) => e.values.water_temp != null && e.values.temp != null);
  if (water.length >= 3) {
    const range = (xs: number[]) => Math.max(...xs) - Math.min(...xs);
    const airRange = range(water.map((e) => e.values.temp!));
    const seaRange = range(water.map((e) => e.values.water_temp!));
    clues.push(`기록한 날들 동안 공기 온도는 ${airRange.toFixed(1)}℃, 바다 온도는 ${seaRange.toFixed(1)}℃ 오르내렸어요. 어느 쪽이 더 천천히 변하나요?`);
  }

  return clues;
}

// ── 저장 (이 기기에만) ──────────────────────────────────────────

export const STORAGE_KEY = "jll-diary-v1";

function isEntry(x: unknown): x is DiaryEntry {
  if (!x || typeof x !== "object") return false;
  const e = x as Partial<DiaryEntry>;
  return typeof e.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(e.date) && typeof e.values === "object" && e.values !== null;
}

/** 저장된 글자 → 일기 목록. 모양이 이상한 줄은 버립니다. */
export function parseDiary(raw: string | null): DiaryEntry[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data.filter(isEntry).sort((a, b) => a.date.localeCompare(b.date)) : [];
  } catch {
    return [];
  }
}

export function loadDiary(): DiaryEntry[] {
  try {
    return parseDiary(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return [];
  }
}

export function saveDiary(list: DiaryEntry[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

export type DiaryStep = "sky" | "feel" | "note" | "predict";
/** 나이별 노트 단계 순서. 유아: 하늘 · 느낌만 / 저학년: 쓰기는 마지막(골라서) / 고학년: 모두 */
export function diarySteps(age: ContentBand): DiaryStep[] {
  if (age === "kid") return ["sky", "feel"];
  if (age === "low") return ["sky", "feel", "predict", "note"];
  return ["sky", "feel", "note", "predict"];
}
