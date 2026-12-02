// "내가 한 것" 도장. 교과서 장 · 미션 · 놀이를 끝낸 날짜를 이 기기(브라우저)에만 저장합니다.
// 서버로 보내지 않고, 이름 · 위치는 없습니다. 도장 수는 "제주 미래 조각"으로도 보여 줘요.
import { MISSIONS } from "@/data/missions";
import { CHAPTERS } from "@/data/jeju";

export type StampKind = "chapter" | "mission" | "play";
/** 종류별로 { id: "YYYY-MM-DD"(처음 끝낸 날) } */
export type Progress = Record<StampKind, Record<string, string>>;

export const PROGRESS_KEY = "jejulivelab.progress.v1";
export const PIECES = 12; // 제주 미래 조각 칸 수
export const PLAY_IDS = ["windmill", "iss"] as const;

export const emptyProgress = (): Progress => ({ chapter: {}, mission: {}, play: {} });

/** 한국 날짜(YYYY-MM-DD) */
export function kstDate(at: Date): string {
  return new Date(at.getTime() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

/** 도장 찍기. 이미 있으면 처음 날짜를 그대로 둡니다(새 객체를 돌려줌). */
export function addStamp(p: Progress, kind: StampKind, id: string, date: string): Progress {
  if (p[kind][id]) return p;
  return { ...p, [kind]: { ...p[kind], [id]: date } };
}

export function stampCount(p: Progress, kind?: StampKind): number {
  const kinds: StampKind[] = kind ? [kind] : ["chapter", "mission", "play"];
  return kinds.reduce((n, k) => n + Object.keys(p[k]).length, 0);
}

/** 이번 달(month = "YYYY-MM")에 찍은 도장 수 */
export function stampsInMonth(p: Progress, month: string): number {
  return (["chapter", "mission", "play"] as StampKind[]).reduce((n, k) => n + Object.values(p[k]).filter((d) => d.startsWith(month)).length, 0);
}

/** 제주 미래 조각: 도장 하나에 한 조각, 최대 PIECES 칸 */
export const pieces = (p: Progress) => Math.min(PIECES, stampCount(p));

/** 끝(end) 날짜까지 7일(오래된 날 → end) */
export function weekDates(end: string): string[] {
  const t = Date.parse(`${end}T00:00:00Z`);
  return Array.from({ length: 7 }, (_, i) => new Date(t - (6 - i) * 86400000).toISOString().slice(0, 10));
}

/** end 부터 거꾸로 이어서 기록한 날 수(end 에 기록이 없으면 그 전날부터 셈) */
export function streakDays(dates: string[], end: string): number {
  const set = new Set(dates);
  let t = Date.parse(`${end}T00:00:00Z`);
  if (!set.has(end)) t -= 86400000;
  let n = 0;
  while (set.has(new Date(t).toISOString().slice(0, 10))) {
    n += 1;
    t -= 86400000;
  }
  return n;
}

/** 날짜로 정하는 오늘의 미션(교과서 "오늘의 한 장"과 같은 방식, 날마다 바뀜) */
export function missionOfDay(at: Date) {
  const day = Math.floor(Date.parse(`${kstDate(at)}T00:00:00Z`) / 86400000);
  return MISSIONS[(day * 7) % MISSIONS.length];
}

export const TOTALS = { chapter: CHAPTERS.length, mission: MISSIONS.length, play: PLAY_IDS.length };

// ── 저장(브라우저에서만) ──
export function loadProgress(): Progress {
  if (typeof window === "undefined") return emptyProgress();
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) return emptyProgress();
    const v = JSON.parse(raw) as Partial<Progress>;
    const e = emptyProgress();
    return { chapter: { ...e.chapter, ...v.chapter }, mission: { ...e.mission, ...v.mission }, play: { ...e.play, ...v.play } };
  } catch {
    return emptyProgress();
  }
}

/** 도장을 찍고 저장. 저장이 막힌 브라우저에서는 조용히 넘어갑니다. */
export function markDone(kind: StampKind, id: string, at = new Date()): Progress {
  const next = addStamp(loadProgress(), kind, id, kstDate(at));
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("jejulivelab-progress"));
  } catch {
    /* 저장 못 해도 화면은 그대로 */
  }
  return next;
}

// ── 놀이터 기록 → 나의 탐구 노트 ─────────────────────────────
// 미니게임 결과를 한 줄씩 이 기기에만 적어 둡니다(이름 · 위치 없음, 서버로 보내지 않음).
export type PlayGame = (typeof PLAY_IDS)[number];
export type PlayLog = { date: string; game: PlayGame; result: string };
export const PLAYLOG_KEY = "jejulivelab.playlog.v1";

/** 같은 날 같은 놀이는 새 결과로 바꾸고, 최근 30줄만 남겨요(순수 함수). */
export function upsertPlay(list: PlayLog[], entry: PlayLog): PlayLog[] {
  const rest = list.filter((l) => !(l.date === entry.date && l.game === entry.game));
  return [entry, ...rest].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);
}

export function loadPlayLog(): PlayLog[] {
  if (typeof window === "undefined") return [];
  try {
    const v = JSON.parse(window.localStorage.getItem(PLAYLOG_KEY) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function logPlay(game: PlayGame, result: string, at = new Date()): PlayLog[] {
  const next = upsertPlay(loadPlayLog(), { date: kstDate(at), game, result });
  try {
    window.localStorage.setItem(PLAYLOG_KEY, JSON.stringify(next));
  } catch {
    /* 저장 못 해도 놀이는 그대로 */
  }
  return next;
}
