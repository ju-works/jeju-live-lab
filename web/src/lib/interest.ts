import type { DiaryEntry } from "@/lib/diary";
import type { PlayLog, Progress } from "@/lib/progress";

export const INTEREST_FIELDS = ["wind", "sunlight", "seaWater", "life", "nature", "space"] as const;
export type InterestField = (typeof INTEREST_FIELDS)[number];

export const INTEREST_WEIGHTS = { content: 1, research: 2, challenge: 3, experience: 3, diary: 3 } as const;
export const MIN_REPRESENTATIVE_ACTIVITIES = 5;

export type InterestScore = {
  field: InterestField;
  systemCount: number;
  selfReportCount: number;
  validActivityCount: number;
  isRepresentative: boolean;
  raw: number;
  maxRaw: number;
  normalized: number;
};
export type InterestProfile = Record<InterestField, InterestScore>;

type FieldRule = { chapters: readonly string[]; missions: readonly string[]; plays: readonly string[]; selfReport: (entry: DiaryEntry) => boolean };
const has = (entry: DiaryEntry, ...keys: (keyof DiaryEntry["values"])[]) => keys.some((key) => entry.values[key] != null);

/** 자동 관측값만 저장된 일기는 자기 보고 활동으로 세지 않습니다. */
export const isMeaningfulDiary = (entry: DiaryEntry) => Boolean(entry.note.trim() || entry.sky || entry.feel || entry.predict_wind);

/** 한 콘텐츠 ID는 하나의 축에만 배정해 복합 분야 중복 점수를 막습니다. */
export const INTEREST_RULES: Record<InterestField, FieldRule> = {
  wind: { chapters: ["offshore-wind"], missions: ["e01", "e02", "e03", "e04", "e05", "e06"], plays: ["windmill"], selfReport: (e) => has(e, "wind") || e.predict_wind != null },
  sunlight: { chapters: ["solar-island"], missions: ["e07", "e08", "b01"], plays: [], selfReport: (e) => e.sky != null || has(e, "humidity") },
  seaWater: { chapters: ["haenyeo-tide", "spring-water"], missions: ["l02"], plays: [], selfReport: (e) => has(e, "water_temp") },
  life: { chapters: ["gotjawal", "korean-fir"], missions: ["b02"], plays: [], selfReport: (e) => e.feel != null },
  nature: { chapters: ["basalt-holes", "stone-wall", "oreum"], missions: ["l01"], plays: [], selfReport: (e) => has(e, "temp", "hallasan_temp") },
  space: { chapters: ["canopus", "iss-over-jeju", "small-satellite"], missions: ["s01", "s02", "s03", "s04", "s05", "s06", "s07", "s08"], plays: ["iss"], selfReport: (e) => has(e, "moon_age") },
};

export const INTEREST_ACTIVITY_COUNTS = Object.fromEntries(
  INTEREST_FIELDS.map((field) => [field, {
    content: INTEREST_RULES[field].chapters.length,
    challenge: INTEREST_RULES[field].missions.length,
    experience: INTEREST_RULES[field].plays.length,
  }]),
) as Record<InterestField, { content: number; challenge: number; experience: number }>;

function completedCount(source: Record<string, string>, ids: readonly string[]): number {
  return ids.reduce((count, id) => count + (source[id] ? 1 : 0), 0);
}

/** 시스템 확인 기록과 자기 보고 기록을 분리해 0~100 정규화 점수를 계산합니다. */
export function buildInterestProfile(progress: Progress, diary: readonly DiaryEntry[], playLog: readonly PlayLog[] = []): InterestProfile {
  const meaningfulDiary = diary.filter(isMeaningfulDiary);
  return Object.fromEntries(INTEREST_FIELDS.map((field) => {
    const rule = INTEREST_RULES[field];
    const chapters = completedCount(progress.chapter, rule.chapters);
    const missions = completedCount(progress.mission, rule.missions);
    // progress.play는 화면 진입 때도 기록되므로 단순 클릭으로 보고 집계하지 않습니다.
    const experiences = new Set(playLog.filter((entry) => rule.plays.includes(entry.game)).map((entry) => entry.game)).size;
    const systemCount = chapters + missions + experiences;
    const selfReportCount = meaningfulDiary.filter((entry) => rule.selfReport(entry)).length;
    const raw = chapters * INTEREST_WEIGHTS.content + missions * INTEREST_WEIGHTS.challenge + experiences * INTEREST_WEIGHTS.experience + selfReportCount * INTEREST_WEIGHTS.diary;
    const maxRaw = rule.chapters.length * INTEREST_WEIGHTS.content + rule.missions.length * INTEREST_WEIGHTS.challenge + rule.plays.length * INTEREST_WEIGHTS.experience + meaningfulDiary.length * INTEREST_WEIGHTS.diary;
    const normalized = maxRaw === 0 ? 0 : Math.round((raw / maxRaw) * 100);
    const validActivityCount = systemCount + selfReportCount;
    return [field, { field, systemCount, selfReportCount, validActivityCount, isRepresentative: validActivityCount >= MIN_REPRESENTATIVE_ACTIVITIES, raw, maxRaw, normalized } satisfies InterestScore];
  })) as InterestProfile;
}
