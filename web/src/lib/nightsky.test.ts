import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { constellationLiveStatus, constellationMatchesMonth, CONSTELLATIONS, direction, IAU_CONSTELLATIONS, IAU_COUNTS, IAU_LINES_META, iauLineSegments, isDark, jejuSpecial, kstMonth, moonNow, SEOGWIPO_SPECIAL, skyStars, starWatch, tonightAt, visibleConstellations } from "@/lib/nightsky";
import type { Weather } from "@/lib/now";

describe("오늘 밤 제주 하늘", () => {
  const night = new Date("2026-12-04T23:00:00+09:00");
  it("북극성은 늘 북쪽, 높이 ≈ 제주 위도", () => {
    const p = skyStars(night).find((s) => s.id === "polaris")!;
    expect(p.elevation).toBeGreaterThan(32);
    expect(p.elevation).toBeLessThan(35);
    expect(direction(p.azimuth)).toBe("북쪽");
  });
  it("12월 밤 11시: 오리온 · 카시오페이아는 보이고 전갈은 안 보여요", () => {
    const ids = visibleConstellations(night).map((c) => c.id);
    expect(ids).toContain("orion");
    expect(ids).toContain("cassiopeia");
    expect(ids).not.toContain("scorpius");
  });
  it("7월 밤 9시: 전갈 · 여름 대삼각형", () => {
    const ids = visibleConstellations(new Date("2026-07-15T21:00:00+09:00")).map((c) => c.id);
    expect(ids).toContain("scorpius");
    expect(ids).toContain("summer-triangle");
    expect(ids).not.toContain("orion");
  });
  it("달 · 어두움 · 저녁 시각", () => {
    const m = moonNow(night);
    expect(m.fraction).toBeGreaterThanOrEqual(0);
    expect(m.fraction).toBeLessThanOrEqual(1);
    expect(isDark(night)).toBe(true);
    expect(isDark(new Date("2026-12-04T13:00:00+09:00"))).toBe(false);
    expect(tonightAt(new Date("2026-12-04T10:00:00+09:00"), 19).toISOString()).toBe("2026-12-04T10:00:00.000Z");
  });
});

describe("오늘 밤 별 보기 · 제주라서", () => {
  const base: Weather = { place: "제주시", temp: 5, wind: 2, wind_dir: 0, humidity: 60, rain_1h: 0, pty: 0, pty_label: "없음", observed_at: "2026-12-04 18:00", source: "기상청", sky_code: 1, sky_label: "맑음" };
  it("밤 예보가 있으면 밤 값으로", () => {
    const w = starWatch({ ...base, sky_next: [{ time: "17:00", sky_code: 4, sky_label: "흐림" }, { time: "20:00", sky_code: 3, sky_label: "구름많음" }] });
    expect(w.line).toContain("20:00");
    expect(w.line).toContain("구름많음");
  });
  it("밤 예보가 없으면 지금 값 + 저녁에 다시", () => {
    const w = starWatch({ ...base, sky_next: [{ time: "11:00", sky_code: 1, sky_label: "맑음" }] });
    expect(w.line).toContain("지금 제주시 하늘 맑음");
    expect(w.sub).toContain("저녁에 다시");
  });
  it("비 · 값 없음은 짐작하지 않아요", () => {
    expect(starWatch({ ...base, pty: 1, pty_label: "비" }).line).toContain("비");
    expect(starWatch(null).line).toContain("—");
  });
  it("노인성 · 전갈 꼬리: 제주가 서울보다 높이", () => {
    const j = jejuSpecial(new Date("2026-12-04T18:00:00+09:00"));
    expect(j.canopus.jeju).toBeGreaterThan(3.5);
    expect(j.canopus.seoul).toBeLessThan(0);
    expect(j.shaula.jeju - j.shaula.seoul).toBeCloseTo(4.07, 1);
    expect(j.canopus.best).not.toBeNull(); // 12월 새벽엔 떠요
  });
});

describe("공식 88개 별자리 제주시(KST) 기준 데이터", () => {
  it("IAU 88개 중 제주시 관측 가능 79개(전부 63 · 일부 16) 및 앱 JSON 일치", () => {
    expect(IAU_COUNTS).toEqual({ iauTotal: 88, observableTotal: 79, full: 63, partial: 16, none: 9 });
    expect(IAU_CONSTELLATIONS).toHaveLength(79);
    expect(SEOGWIPO_SPECIAL.id).toBe("canopus");
    expect(JSON.parse(readFileSync("../app/assets/data/constellations.json", "utf8"))).toEqual(
      JSON.parse(readFileSync("src/data/constellations.json", "utf8")),
    );
  });
  it("실제 관측 가능 여부는 KST 시각에 따라 달라져요", () => {
    const ori = IAU_CONSTELLATIONS.find((c) => c.abbr === "Ori")!;
    const decNight = constellationLiveStatus(ori, new Date("2026-12-04T23:00:00+09:00"));
    const julNight = constellationLiveStatus(ori, new Date("2026-07-15T21:00:00+09:00"));
    expect(decNight.visibleNow).toBe(true);
    expect(decNight.elevation).toBeGreaterThan(10);
    expect(julNight.visibleNow).toBe(false);
  });
  it("월별 필터와 추가 연결선 별자리 수가 맞아요", () => {
    const ori = IAU_CONSTELLATIONS.find((c) => c.abbr === "Ori")!;
    expect(constellationMatchesMonth(ori, 2)).toBe(true);
    expect(kstMonth(new Date("2026-12-05T20:00:00+09:00"))).toBe(12);
    expect(CONSTELLATIONS.filter((c) => c.lines.length > 0).length).toBeGreaterThanOrEqual(15);
    expect(IAU_LINES_META.count).toBe(79);
    expect(IAU_LINES_META.license).toBe("BSD-3-Clause");
    expect(iauLineSegments("Ori", new Date("2026-12-04T23:00:00+09:00")).length).toBeGreaterThan(0);
  });
});
