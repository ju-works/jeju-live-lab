// 제주 자연 교과서의 "오늘 제주에서는" 칸. 서버 /now 의 실제 값으로만 만들고, 값이 없으면 null 입니다.
import { CHAPTERS, LAYERS, type Chapter, type Layer, type LiveKey } from "@/data/jeju";
import { kmLabel } from "@/lib/format";
import { windFriend } from "@/lib/missions";
import type { JejuNow } from "@/lib/now";
import { compassName, distanceKm, issAboveJeju, JEJU } from "@/lib/scene";

export type Live = { label: string; value: string; note?: string; series?: { at: string; v: number }[] };

/** 해 높이(도) → 1m 막대의 그림자 길이(m). 해가 지평선 아래면 null. 기하 계산(그림자 = 높이 ÷ tan(해 높이)). */
export function shadowOfOneMeter(sunAltitudeDeg: number): number | null {
  if (sunAltitudeDeg <= 0.5) return null;
  return 1 / Math.tan((sunAltitudeDeg * Math.PI) / 180);
}

/** 노인성을 볼 수 있는 계절(추분 무렵 9/23 ~ 춘분 무렵 3/21, 한국천문연구원 설명 기준의 어림). */
export function canopusSeason(at: Date): boolean {
  const kst = new Date(at.getTime() + 9 * 3600 * 1000);
  const md = (kst.getUTCMonth() + 1) * 100 + kst.getUTCDate();
  return md >= 923 || md <= 321;
}

export function jejuLive(key: LiveKey, data: JejuNow | null, sunAltitude: number | null): Live | null {
  if (key === "none") return null;
  const c = data?.layers.coast;
  const h = data?.layers.hallasan;
  const sea = data?.layers.sea;
  const sky = data?.layers.sky;
  switch (key) {
    case "tideLow": {
      const pts = (sea?.tide_predicted ?? []).filter((p): p is { at: string; tide_cm: number } => p.tide_cm != null);
      if (pts.length < 3) return null;
      const low = pts.reduce((a, b) => (b.tide_cm < a.tide_cm ? b : a));
      const high = pts.reduce((a, b) => (b.tide_cm > a.tide_cm ? b : a));
      return {
        label: "오늘 제주항 예측 물 높이",
        value: `가장 낮은 물 ${low.at.slice(11, 16)} (${Math.round(low.tide_cm)}cm) · 가장 높은 물 ${high.at.slice(11, 16)} (${Math.round(high.tide_cm)}cm)`,
        note: "국립해양조사원 예측 조위",
        series: pts.map((p) => ({ at: p.at.slice(11, 16), v: p.tide_cm })),
      };
    }
    case "seaWind":
      if (c?.wind == null) return null;
      return {
        label: "지금 제주시 바람",
        value: `초속 ${c.wind}m · ${windFriend(c.wind)}`,
        note: c.wind >= 3 ? "풍력발전기가 돌 수 있는 바람이에요(보통 초속 3~4m부터)." : "풍력발전기는 천천히 돌거나 쉬고 있을 거예요.",
      };
    case "wallWind":
      if (c?.wind == null || c.wind_dir == null) return null;
      return { label: "지금 돌담에 부는 바람", value: `${compassName(c.wind_dir)}쪽에서 초속 ${c.wind}m`, note: "기상청 초단기실황 (제주시)" };
    case "rainNow":
      if (!c) return null;
      return {
        label: "지금 제주시 하늘",
        value: c.pty != null && c.pty > 0 ? `${c.pty_label ?? "비·눈"}이(가) 와요 — 땅속으로 물이 스며드는 중!` : "비·눈 없음",
        note: c.humidity != null ? `습도 ${c.humidity}%` : undefined,
      };
    case "oreumSun": {
      if (sunAltitude == null) return null;
      const s = shadowOfOneMeter(sunAltitude);
      return {
        label: "지금 해 높이",
        value: s == null ? "해가 졌어요 — 그림자가 없어요" : `약 ${Math.round(sunAltitude)}도 · 1m 막대 그림자 약 ${s.toFixed(1)}m`,
        note: "지금 시각으로 계산한 값",
      };
    }
    case "forestAir":
      if (c?.temp == null) return null;
      return { label: "지금 제주시 공기", value: `${c.temp}℃${c.humidity != null ? ` · 습도 ${c.humidity}%` : ""}`, note: "곶자왈 숲속은 바깥과 다를 수 있어요." };
    case "solarSky":
      if (c?.sky_label == null) return null;
      return {
        label: "지금 제주시 하늘",
        value: `${c.sky_label}${sunAltitude != null ? (sunAltitude > 0 ? ` · 해 높이 약 ${Math.round(sunAltitude)}도` : " · 해가 졌어요") : ""}`,
        note: c.sky_code === 1 ? "맑아서 햇빛 전기가 많이 만들어지는 하늘이에요." : "구름이 햇빛을 가려 햇빛 전기가 줄어요.",
      };
    case "hallasanCold":
      if (h?.temp == null) return null;
      return {
        label: "지금 한라산 쪽 기온",
        value: `${h.temp}℃${c?.temp != null ? ` (제주시 ${c.temp}℃보다 ${(c.temp - h.temp).toFixed(1)}℃ 낮음)` : ""}`,
        note: "정상 부근 5km 칸의 값",
      };
    case "southStar": {
      if (!data) return null;
      const season = canopusSeason(new Date(data.updated_at));
      return {
        label: "노인성 관측 계절",
        value: season ? "지금은 노인성을 볼 수 있는 계절이에요" : "지금은 노인성을 보기 어려운 계절이에요",
        note: `${sky?.sunset ? `오늘 해 지는 시각 ${sky.sunset}. ` : ""}남쪽 수평선이 트인 곳, 맑은 밤에만 볼 수 있어요.${c?.sky_code === 4 ? " 지금은 흐려요." : ""}`,
      };
    }
    case "issNow": {
      const iss = data?.layers.space?.iss;
      if (!iss) return null;
      return {
        label: "지금 우주 집",
        value: issAboveJeju(iss) ? "제주 하늘 위를 지나는 중!" : `제주에서 ${kmLabel(distanceKm(JEJU, { lat: iss.lat, lng: iss.lon }))} 떨어진 곳`,
        note: `높이 약 ${Math.round(iss.altitude_km)}km`,
      };
    }
  }
}

export function chapterById(id: string): Chapter | undefined {
  return CHAPTERS.find((c) => c.id === id);
}

export function chaptersByLayer(): { layer: (typeof LAYERS)[number]; chapters: Chapter[] }[] {
  return LAYERS.map((layer) => ({ layer, chapters: CHAPTERS.filter((c) => c.layer === (layer.id as Layer)) })).filter((g) => g.chapters.length > 0);
}

/** 오늘의 한 장: 한국 날짜로 매일 한 장씩 돌아가며. */
export function chapterOfDay(at: Date): Chapter {
  const kst = new Date(at.getTime() + 9 * 3600 * 1000);
  const day = Math.floor(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate()) / 86400000);
  return CHAPTERS[day % CHAPTERS.length];
}
