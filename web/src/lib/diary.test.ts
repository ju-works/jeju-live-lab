import { describe, expect, it } from "vitest";
import type { JejuNow } from "@/lib/now";
import {
  addDays,
  checkPredictions,
  entryDate,
  findClues,
  kstDate,
  makeEntry,
  parseDiary,
  removeEntry,
  shortDate,
  upsertEntry,
  weekSeries,
  type DiaryEntry,
  type DiaryValues,
} from "@/lib/diary";
import demo from "../../public/demo/now.json";

const DATA = demo as unknown as JejuNow;
const PICK = { sky: "cloudy" as const, feel: "cool" as const, note: "  바람이 약했어요  ", predict_wind: "more" as const };

// 테스트용 기록(실제 값 아님)
function entry(date: string, v: Partial<DiaryValues>, extra: Partial<DiaryEntry> = {}): DiaryEntry {
  return {
    date,
    observed_at: `${date} 10:00`,
    demo: false,
    values: { temp: null, wind: null, humidity: null, hallasan_temp: null, water_temp: null, moon_age: null, ...v },
    sky: null,
    feel: null,
    note: "",
    predict_wind: null,
    ...extra,
  };
}

describe("데이터 일기", () => {
  it("한국 날짜로 하루를 나눠요", () => {
    expect(kstDate(new Date("2026-12-01T14:59:00Z"))).toBe("2026-12-01");
    expect(kstDate(new Date("2026-12-01T15:00:00Z"))).toBe("2026-12-02");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(shortDate("2026-12-02")).toBe("12/2(수)");
  });

  it("오늘 값을 자동으로 적고, 데모 데이터면 데모 날짜와 표시를 남겨요", () => {
    const e = makeEntry(DATA, new Date("2026-12-05T01:00:00Z"), PICK);
    expect(e.date).toBe("2026-12-01");
    expect(e.demo).toBe(true);
    expect(e.values.wind).toBe(1.0);
    expect(e.values.moon_age).toBe(22.2);
    expect(e.note).toBe("바람이 약했어요");
  });

  it("진짜 데이터면 오늘 한국 날짜", () => {
    const real = { ...DATA, demo: undefined };
    expect(entryDate(real, new Date("2026-12-05T01:00:00Z"))).toBe("2026-12-05");
  });

  it("받지 못한 값은 지어내지 않고 null", () => {
    const empty = { ...DATA, layers: { ...DATA.layers, coast: null, sky: null } };
    const e = makeEntry(empty, new Date(), PICK);
    expect(e.values.temp).toBeNull();
    expect(e.values.moon_age).toBeNull();
  });

  it("같은 날은 하나만, 날짜순", () => {
    let list = upsertEntry([], entry("2026-12-03", { wind: 3 }));
    list = upsertEntry(list, entry("2026-12-01", { wind: 1 }));
    list = upsertEntry(list, entry("2026-12-03", { wind: 5 }));
    expect(list.map((e) => e.date)).toEqual(["2026-12-01", "2026-12-03"]);
    expect(list[1].values.wind).toBe(5);
    expect(removeEntry(list, "2026-12-01").length).toBe(1);
  });

  it("일주일 그래프: 기록 없는 날은 빈칸", () => {
    const list = [entry("2026-12-01", { temp: 10 }), entry("2026-12-03", { temp: 12 })];
    const week = weekSeries(list, "temp", "2026-12-03");
    expect(week.length).toBe(7);
    expect(week[6]).toEqual({ date: "2026-12-03", v: 12 });
    expect(week[5].v).toBeNull();
    expect(week[4].v).toBe(10);
  });

  it("어제 한 바람 예측을 오늘 실제 값으로 채점해요", () => {
    const list = [
      entry("2026-12-01", { wind: 2 }, { predict_wind: "more" }),
      entry("2026-12-02", { wind: 6 }, { predict_wind: "same" }),
      entry("2026-12-03", { wind: 6.5 }),
      entry("2026-12-05", { wind: 1 }), // 하루 건너뛰면 채점하지 않음
    ];
    const checks = checkPredictions(list);
    expect(checks.length).toBe(2);
    expect(checks[0]).toMatchObject({ date: "2026-12-02", result: "more", hit: true });
    expect(checks[1]).toMatchObject({ date: "2026-12-03", result: "same", hit: true });
  });

  it("규칙 찾기: 3일 이상이면 기록에 있는 사실로만 질문해요", () => {
    expect(findClues([entry("2026-12-01", { wind: 1 })])).toEqual([]);
    const list = [
      entry("2026-12-01", { wind: 2, temp: 15, hallasan_temp: 3, moon_age: 10, water_temp: 18.5 }),
      entry("2026-12-02", { wind: 9, temp: 11, hallasan_temp: -1, moon_age: 11, water_temp: 18.4 }, { sky: "overcast" }),
      entry("2026-12-03", { wind: 4, temp: 13, hallasan_temp: 1, moon_age: 12, water_temp: 18.3 }),
    ];
    const clues = findClues(list).join("\n");
    expect(clues).toContain("12/2(수), 9.0 m/s");
    expect(clues).toContain("☁️ 흐려요");
    expect(clues).toContain("3일 중 3일은 한라산이 제주시보다 추웠어요");
    expect(clues).toContain("2일 동안 10.0일에서 12.0일로");
    expect(clues).toContain("공기 온도는 4.0℃, 바다 온도는 0.2℃");
  });

  it("저장된 글자가 깨져 있어도 멈추지 않아요", () => {
    expect(parseDiary("{망가짐")).toEqual([]);
    expect(parseDiary(JSON.stringify([{ date: "어제" }, entry("2026-12-02", {}), entry("2026-12-01", {})])).map((e) => e.date)).toEqual(["2026-12-01", "2026-12-02"]);
  });
});

describe("노트 단계 순서", () => {
  it("유아 2단계 · 저학년은 쓰기 마지막 · 고학년 4단계", async () => {
    const { diarySteps } = await import("@/lib/diary");
    expect(diarySteps("kid")).toEqual(["sky", "feel"]);
    expect(diarySteps("low")).toEqual(["sky", "feel", "predict", "note"]);
    expect(diarySteps("high")).toEqual(["sky", "feel", "note", "predict"]);
  });
});
