import { describe, expect, it } from "vitest";
import type { JejuNow } from "@/lib/now";
import { dayStart, forecastAt, kstHHMM, parseKst, sceneStateAt, tempAtHeight, tempColor, tideAt, windArrow } from "@/lib/timeline";
import demo from "../../public/demo/now.json";

const DATA = demo as unknown as JejuNow;
const at = (hhmm: string) => parseKst(`2026-12-01 ${hhmm}`)!;

describe("시간 이동", () => {
  it("한국 시각 글자를 읽고 쓰기", () => {
    expect(parseKst("2026-12-01 10:00")!.toISOString()).toBe("2026-12-01T01:00:00.000Z");
    expect(kstHHMM(at("07:30"))).toBe("07:30");
    expect(kstHHMM(dayStart(DATA))).toBe("00:00");
  });

  it("조위는 예측표 두 점 사이를 이어 읽어요 (실제 2026-12-01 예측표)", () => {
    const series = DATA.layers.sea!.tide_predicted;
    expect(tideAt(series, at("00:00"))).toBe(132);
    expect(tideAt(series, at("00:30"))).toBeCloseTo((132 + 154.7) / 2, 5);
    expect(tideAt(series, parseKst("2026-12-02 05:00")!)).toBeNull();
  });

  it("예보 칸: 10시부터 6시간만 있고 그 밖은 없음", () => {
    expect(forecastAt(DATA, at("12:20"))?.time).toBe("12:00");
    expect(forecastAt(DATA, at("15:59"))?.time).toBe("15:00");
    expect(forecastAt(DATA, at("16:00"))).toBeNull();
    expect(forecastAt(DATA, at("09:00"))).toBeNull();
  });

  it("고른 시각의 장면: 예보가 있으면 예보, 없으면 '자료 없음'(지어내지 않음)", () => {
    const noon = sceneStateAt(DATA, at("12:00"));
    expect(noon).toMatchObject({ wind: 2, wind_src: "forecast", sky_code: 1, tide_src: "predicted" });
    const night = sceneStateAt(DATA, at("22:00"));
    expect(night).toMatchObject({ wind: null, wind_src: "none", sky_code: null, sky_src: "none" });
    expect(night.tide_cm).not.toBeNull();
    const now = sceneStateAt(DATA, null);
    expect(now).toMatchObject({ wind: 1, wind_src: "now", tide_cm: 90, tide_src: "now" });
  });
});

describe("데이터 겹", () => {
  it("높이별 기온: 두 관측 사이를 높이로 이어요", () => {
    const hall = { temp: 6.3, height_m: 1947 };
    expect(tempAtHeight(20, 18, hall)).toBe(18);
    expect(tempAtHeight(1947, 18, hall)).toBeCloseTo(6.3);
    expect(tempAtHeight(983.5, 18, hall)).toBeCloseTo((18 + 6.3) / 2);
    expect(tempAtHeight(-5, 18, hall)).toBe(18);
    expect(tempAtHeight(500, null, hall)).toBeNull();
  });
  it("기온 색: 추우면 파랑, 더우면 주황", () => {
    expect(tempColor(-20)[2]).toBeGreaterThan(tempColor(-20)[0]);
    expect(tempColor(30)[0]).toBeGreaterThan(tempColor(30)[2]);
  });
  it("바람 화살표는 불어 가는 쪽으로 (북풍 → 남쪽 +z)", () => {
    const a = windArrow(0, 5)!;
    expect(a.z).toBeCloseTo(1);
    expect(Math.abs(a.x)).toBeLessThan(1e-9);
    expect(windArrow(null, 5)).toBeNull();
  });
});
