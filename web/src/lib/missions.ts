// 미션의 "오늘의 정답"을 서버 /now 의 실제 값으로 계산합니다. 순수 함수라 화면 없이 테스트합니다.
// 값이 없으면 지어내지 않고 null 을 돌려줍니다(화면에는 "지금은 확인할 수 없어요").
import type { AnswerFrom } from "@/data/missions";
import { kmLabel } from "@/lib/format";
import type { JejuNow } from "@/lib/now";
import { compassName, distanceKm, issAboveJeju, JEJU } from "@/lib/scene";

/** 아이용 바람 이름(이 앱이 정한 쉬운 기준). */
export function windFriend(windMs: number): string {
  if (windMs < 4) return "살랑살랑 바람 🙂";
  if (windMs < 8) return "솔솔 부는 바람 😊";
  return "쌩쌩 바람 😆";
}

/** 달 나이(일) → 달 모양 이름. 한 달은 약 29.5일. */
export function moonShapeName(age: number): string {
  if (age < 1.8 || age >= 27.7) return "거의 안 보이는 달(삭)";
  if (age < 6.4) return "초승달";
  if (age < 8.4) return "상현달(오른쪽 반달)";
  if (age < 13.8) return "점점 차오르는 달";
  if (age < 15.8) return "보름달";
  if (age < 21.2) return "점점 기우는 달";
  if (age < 23.2) return "하현달(왼쪽 반달)";
  return "그믐달";
}

/** "07:19", "17:26" → 낮 길이(시간, 소수 한 자리). */
export function daylightHours(sunrise: string, sunset: string): number {
  const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  return Math.round(((toMin(sunset) - toMin(sunrise)) / 60) * 10) / 10;
}

export function liveAnswer(kind: AnswerFrom, now: JejuNow | null, sunAltitudeDeg?: number): string | null {
  if (!now) return null;
  const { coast, hallasan, sea, sky, space } = now.layers;
  switch (kind) {
    case "windFriend":
      return coast?.wind != null ? `${windFriend(coast.wind)} (초속 ${coast.wind}m)` : null;
    case "windSpeed":
      return coast?.wind != null ? `지금 제주시 바람은 초속 ${coast.wind}m` : null;
    case "turbineSpinning":
      return coast?.wind != null ? (coast.wind >= 3 ? `돌고 있어요 (초속 ${coast.wind}m ≥ 3m)` : `거의 멈춰 있어요 (초속 ${coast.wind}m < 3m)`) : null;
    case "windDirection":
      return coast?.wind_dir != null ? `${compassName(coast.wind_dir)}쪽에서 불어와요 (${coast.wind_dir}°)` : null;
    case "daylight":
      return sky?.sunrise && sky?.sunset ? `${sky.sunrise}~${sky.sunset}, 약 ${daylightHours(sky.sunrise, sky.sunset)}시간` : null;
    case "skyCover":
      if (coast?.sky_code == null) return null;
      return coast.sky_code === 1 ? "맑음 — 햇빛이 많아요" : coast.sky_code === 3 ? "구름많음 — 햇빛이 줄어요" : "흐림 — 햇빛이 많이 줄어요";
    case "issDistance": {
      const iss = space?.iss;
      if (!iss) return null;
      if (issAboveJeju(iss)) return "지금 제주 하늘 위에 있어요!";
      return `제주에서 ${kmLabel(distanceKm(JEJU, { lat: iss.lat, lng: iss.lon }))} · 높이 약 ${Math.round(iss.altitude_km)}km`;
    }
    case "issSpeedPerSecond": {
      const iss = space?.iss;
      if (!iss) return null;
      const perSecond = iss.velocity_kmh / 3600;
      return `1초에 약 ${perSecond.toFixed(1)}km — 제주 한 바퀴(약 180km)를 약 ${Math.round(180 / perSecond)}초에`;
    }
    case "moonShape":
      return sky?.moon_age != null ? `${moonShapeName(sky.moon_age)} (달 나이 ${sky.moon_age}일)` : null;
    case "moonrise":
      if (!sky) return null;
      return sky.moonrise ? `${sky.moonrise}에 떠요` : "오늘은 달이 뜨지 않는 날이에요";
    case "starsTonight":
      if (!sky?.sunset || coast?.sky_code == null) return null;
      return coast.sky_code === 4
        ? `${sky.sunset} 뒤에도 흐려서 보기 어려워요`
        : `${sky.sunset}에 해가 지고 나면 볼 수 있어요 (지금 하늘: ${coast.sky_label})`;
    case "hallasanGap":
      return coast?.temp != null && hallasan?.temp != null
        ? `제주시 ${coast.temp}℃, 한라산 ${hallasan.temp}℃ → ${(coast.temp - hallasan.temp).toFixed(1)}℃ 차이`
        : null;
    case "tideTrend":
      if (!sea?.tide_trend) return null;
      return sea.tide_trend === "rising" ? "밀물 — 물이 들어오고 있어요" : sea.tide_trend === "falling" ? "썰물 — 물이 빠지고 있어요" : "물 높이가 거의 그대로예요";
    case "sunHigh":
      if (sunAltitudeDeg == null) return null;
      if (sunAltitudeDeg <= 0) return "지금은 해가 졌어요";
      return sunAltitudeDeg > 30 && coast?.sky_code === 1 ? "해가 높고 맑아요 — 모자를 써요" : "해가 낮거나 구름이 있어요";
    case "none":
      return null;
  }
}
