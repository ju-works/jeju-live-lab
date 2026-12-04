import { describe, expect, it } from "vitest";
import type { Weather } from "@/lib/now";
import { peelDry, shadow } from "@/lib/bio";

const w = (p: Partial<Weather>): Weather => ({ place: "제주시", temp: 15, wind: 1, wind_dir: 0, humidity: 60, rain_1h: 0, pty: 0, pty_label: "없음", observed_at: "2026-12-04 11:00", source: "기상청", ...p });

describe("자연 건강 실험실", () => {
  it("귤 껍질 말리기: 지금 습도 · 기온 · 비로만", () => {
    expect(peelDry(w({ humidity: 40, temp: 18 }))!.speed).toBe("fast");
    expect(peelDry(w({ humidity: 61, temp: 14 }))!.speed).toBe("mid");
    expect(peelDry(w({ humidity: 90 }))!.speed).toBe("slow");
    expect(peelDry(w({ humidity: 40, pty: 1, pty_label: "비" }))!.speed).toBe("slow");
    expect(peelDry(w({ humidity: null }))).toBeNull();
    expect(peelDry(null)).toBeNull();
  });
  it("그림자: 해 높이 45°면 키와 같고, 밤엔 없음", () => {
    const noon = shadow(new Date("2026-06-21T12:30:00+09:00"));
    expect(noon.ratio!).toBeLessThan(0.5); // 여름 한낮엔 그림자가 짧아요
    const winter = shadow(new Date("2026-12-21T12:30:00+09:00"));
    expect(winter.ratio!).toBeGreaterThan(1.3); // 겨울 한낮엔 키보다 길어요
    expect(shadow(new Date("2026-12-04T23:00:00+09:00")).ratio).toBeNull();
  });
});
