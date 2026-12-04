import { describe, expect, it } from "vitest";
import type { JejuNow, Weather } from "@/lib/now";
import { flowPath, HALLA_TOP, rainLine, SPRING_SPOTS, waterFlow, waterSteps } from "@/lib/water";

const w = (p: Partial<Weather>): Weather => ({ place: "x", temp: 5, wind: 1, wind_dir: 0, humidity: 80, rain_1h: 0, pty: 0, pty_label: "없음", observed_at: "2026-12-04 11:00", source: "기상청", ...p });

describe("물방울 여행", () => {
  it("지금 비 한 줄", () => {
    expect(rainLine(w({}), "한라산")).toContain("비 · 눈 없음");
    expect(rainLine(w({ pty: 1, pty_label: "비", rain_1h: 2.5 }), "한라산")).toContain("1시간 비 2.5 mm");
    expect(rainLine(null, "한라산")).toBeNull();
    expect(rainLine(w({ pty: null, rain_1h: null, humidity: null }), "제주시")).toBeNull();
  });
  it("사다리 4칸, 값은 한라산 · 해안에만(없으면 null)", () => {
    const steps = waterSteps({ layers: { hallasan: w({}), coast: null } } as unknown as JejuNow);
    expect(steps.map((s) => s.id)).toEqual(["mountain", "midland", "coast", "sea"]);
    expect(steps[0].live).toContain("한라산");
    expect(steps[2].live).toBeNull();
  });
  it("3D 물 겹: 물길은 꼭대기에서 해안까지, 물방울은 지금 한라산 비로만", () => {
    const p = flowPath(SPRING_SPOTS[0], 4);
    expect(p).toHaveLength(5);
    expect(p[0]).toMatchObject({ lng: HALLA_TOP.lng, lat: HALLA_TOP.lat, f: 0 });
    expect(p[4]).toMatchObject({ lng: SPRING_SPOTS[0].lng, lat: SPRING_SPOTS[0].lat, f: 1 });
    expect(waterFlow(w({ pty: 1, pty_label: "비" }))).toMatchObject({ rain: true, drops: 5 });
    expect(waterFlow(w({})).rain).toBe(false);
    expect(waterFlow(null).rain).toBeNull();
    expect(waterFlow(w({ pty: null })).rain).toBeNull();
  });
});
