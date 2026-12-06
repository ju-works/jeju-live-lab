import { describe, expect, it } from "vitest";
import { emptyProgress } from "@/lib/progress";
import type { DiaryEntry } from "@/lib/diary";
import {
  buildInterestProfile,
  INTEREST_ACTIVITY_COUNTS,
  INTEREST_RULES,
  MIN_REPRESENTATIVE_ACTIVITIES,
} from "@/lib/interest";

const diary = (overrides: Partial<DiaryEntry> = {}): DiaryEntry => ({
  date: "2026-12-07",
  observed_at: "2026-12-07T09:00:00+09:00",
  demo: false,
  values: { temp: 12, wind: 2, humidity: 60, hallasan_temp: 3, water_temp: 18, moon_age: 7 },
  sky: "sunny",
  feel: "warm",
  note: "바람을 기록했어요",
  predict_wind: "same",
  ...overrides,
});

describe("interest profile aggregation", () => {
  it("keeps a new user at zero without a representative field", () => {
    const result = buildInterestProfile(emptyProgress(), []);
    expect(Object.values(result).every((score) => score.raw === 0 && !score.isRepresentative)).toBe(true);
  });

  it("separates system completions from meaningful self-report data", () => {
    const progress = emptyProgress();
    progress.chapter["offshore-wind"] = "2026-12-07";
    progress.mission.e01 = "2026-12-07";
    progress.play.windmill = "2026-12-07"; // 화면 진입 스탬프는 집계하지 않음
    const result = buildInterestProfile(progress, [diary()], [
      { date: "2026-12-07", game: "windmill", result: "done" },
    ]);
    expect(result.wind.systemCount).toBe(3);
    expect(result.wind.selfReportCount).toBe(1);
    expect(result.wind.raw).toBe(10);
    expect(result.wind.maxRaw).toBe(25);
    expect(result.wind.normalized).toBe(40);
  });

  it("deduplicates repeated play results and ignores page-entry stamps", () => {
    const progress = emptyProgress();
    progress.play.iss = "2026-12-07";
    const result = buildInterestProfile(progress, [], [
      { date: "2026-12-07", game: "iss", result: "done" },
      { date: "2026-12-08", game: "iss", result: "done again" },
    ]);
    expect(result.space.systemCount).toBe(1);
    expect(result.space.raw).toBe(3);
  });

  it("does not count an auto-recorded empty diary", () => {
    const empty = diary({ values: { temp: 12, wind: 2, humidity: 60, hallasan_temp: 3, water_temp: 18, moon_age: 7 }, sky: null, feel: null, note: "", predict_wind: null });
    const result = buildInterestProfile(emptyProgress(), [empty]);
    expect(result.wind.selfReportCount).toBe(0);
    expect(result.wind.raw).toBe(0);
  });

  it("uses one exclusive field for each content id", () => {
    const ids = Object.values(INTEREST_RULES).flatMap((rule) => [...rule.chapters, ...rule.missions]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(INTEREST_ACTIVITY_COUNTS.wind).toEqual({ content: 1, challenge: 6, experience: 1 });
    expect(INTEREST_ACTIVITY_COUNTS.space).toEqual({ content: 3, challenge: 8, experience: 1 });
  });

  it("does not use prediction correctness as an interest score", () => {
    const hit = buildInterestProfile(emptyProgress(), [diary({ predict_wind: "same" })]);
    const miss = buildInterestProfile(emptyProgress(), [diary({ predict_wind: "more" })]);
    expect(hit.wind).toEqual(miss.wind);
  });

  it("defers representative-field judgment until five valid activities", () => {
    const progress = emptyProgress();
    ["e01", "e02", "e03", "e04"].forEach((id) => { progress.mission[id] = "2026-12-07"; });
    expect(buildInterestProfile(progress, []).wind.isRepresentative).toBe(false);
    progress.chapter["offshore-wind"] = "2026-12-07";
    expect(buildInterestProfile(progress, []).wind.validActivityCount).toBe(MIN_REPRESENTATIVE_ACTIVITIES);
    expect(buildInterestProfile(progress, []).wind.isRepresentative).toBe(true);
  });

  it("returns zero again when records are deleted", () => {
    const progress = emptyProgress();
    progress.chapter.oreum = "2026-12-07";
    expect(buildInterestProfile(progress, []).nature.raw).toBe(1);
    expect(buildInterestProfile(emptyProgress(), []).nature.raw).toBe(0);
  });
});
