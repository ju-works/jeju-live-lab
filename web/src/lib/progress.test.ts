import { describe, expect, it } from "vitest";
import { MISSIONS } from "@/data/missions";
import { addStamp, emptyProgress, kstDate, missionOfDay, pieces, PIECES, stampCount, stampsInMonth, streakDays, upsertPlay, weekDates } from "./progress";

describe("도장", () => {
  it("같은 것은 한 번만, 처음 날짜를 지켜요", () => {
    let p = addStamp(emptyProgress(), "chapter", "haenyeo", "2026-12-01");
    p = addStamp(p, "chapter", "haenyeo", "2026-12-02");
    p = addStamp(p, "mission", "m1", "2026-11-30");
    expect(p.chapter.haenyeo).toBe("2026-12-01");
    expect(stampCount(p)).toBe(2);
    expect(stampCount(p, "mission")).toBe(1);
    expect(stampsInMonth(p, "2026-12")).toBe(1);
  });
  it("조각은 최대 칸 수까지만", () => {
    let p = emptyProgress();
    for (let i = 0; i < 20; i++) p = addStamp(p, "mission", `m${i}`, "2026-12-02");
    expect(pieces(p)).toBe(PIECES);
  });
});

describe("날짜", () => {
  it("한국 날짜로 바꿔요", () => {
    expect(kstDate(new Date("2026-12-01T16:00:00Z"))).toBe("2026-12-02");
  });
  it("일주일과 연속 기록", () => {
    expect(weekDates("2026-12-02")).toEqual(["2026-11-26", "2026-11-27", "2026-11-28", "2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02"]);
    expect(streakDays(["2026-11-30", "2026-12-01", "2026-12-02"], "2026-12-02")).toBe(3);
    expect(streakDays(["2026-11-30", "2026-12-01"], "2026-12-02")).toBe(2); // 오늘 아직 안 적음
    expect(streakDays(["2026-11-28"], "2026-12-02")).toBe(0);
  });
  it("오늘의 미션은 날마다 정해지고 목록 안에 있어요", () => {
    const a = missionOfDay(new Date("2026-12-02T03:00:00Z"));
    expect(MISSIONS).toContain(a);
    expect(missionOfDay(new Date("2026-12-02T10:00:00Z"))).toBe(a);
    expect(missionOfDay(new Date("2026-12-03T03:00:00Z"))).not.toBe(a);
  });
});

it("놀이 기록: 같은 날 같은 놀이는 새 결과로 바꿔요", () => {
  const a = upsertPlay([], { date: "2026-12-03", game: "iss", result: "1번" });
  const b = upsertPlay(a, { date: "2026-12-03", game: "iss", result: "3번" });
  const c = upsertPlay(b, { date: "2026-12-02", game: "windmill", result: "후~" });
  expect(b).toEqual([{ date: "2026-12-03", game: "iss", result: "3번" }]);
  expect(c.map((l) => l.game)).toEqual(["iss", "windmill"]);
});
