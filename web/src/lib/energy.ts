// 3D 제주 "에너지 겹": 풍력 발전 시설 표시 + 지금 바람 · 해 높이로 계산한 한 줄. 발전량은 실시간 공식 자료가 없어 쓰지 않아요.
// 시설: 제주에너지공사 풍력발전단지 5곳(가시리 · 김녕리 · 동복리 · 신창리 · 행원리) — 공공데이터포털 "제주에너지공사_풍력발전기 전력 정보"(15028181) 설명.
//       탐라해상풍력(한경면 두모리 · 금등리 앞바다, 2017 준공) — 언론 보도. 좌표는 마을 기준 대략(지도 표시용, 정확한 위치 아님).
import SunCalc from "suncalc";

export type EnergySite = { id: string; name: string; lng: number; lat: number; sea?: boolean; noLabel?: boolean };

export const ENERGY_SITES: EnergySite[] = [
  { id: "gasi", name: "풍력 발전 시설", lng: 126.735, lat: 33.37 },
  { id: "gimnyeong", name: "풍력 발전 시설", lng: 126.75, lat: 33.555, noLabel: true },
  { id: "dongbok", name: "풍력 발전 시설", lng: 126.705, lat: 33.55, noLabel: true },
  { id: "sinchang", name: "풍력 발전 시설", lng: 126.17, lat: 33.345, noLabel: true }, // 바로 옆 바다 위 시설과 이름표 하나로
  { id: "haengwon", name: "동쪽 바닷가 풍력 발전 시설", lng: 126.795, lat: 33.556 }, // 동복 · 김녕 · 행원 이름표 하나로
  { id: "tamra", name: "땅 · 바다 위 풍력 발전 시설", lng: 126.19, lat: 33.36, sea: true },
];

export const ENERGY_SOURCE = "시설: 공공데이터포털(제주에너지공사 풍력발전단지 5곳) · 언론(탐라해상풍력). 위치는 마을 기준 대략이에요.";

/** 지금 바람 → 풍차 상태(보통의 큰 풍차 기준: 약 3 m/s 부터 돌고, 약 25 m/s 넘으면 안전하게 멈춰요). */
export function turbineState(wind: number | null | undefined): { emoji: string; text: string } | null {
  if (wind == null) return null;
  if (wind < 3) return { emoji: "😴", text: "바람이 약해서 풍차가 거의 서 있어요" };
  if (wind < 12) return { emoji: "🌀", text: "풍차가 돌며 전기를 만들고 있어요" };
  if (wind < 25) return { emoji: "⚡", text: "바람이 세서 풍차가 힘차게 돌아요" };
  return { emoji: "🛑", text: "바람이 너무 세서 풍차를 안전하게 멈춰요" };
}

/** 바람의 힘은 바람 속도의 세제곱에 비례해요: 바람이 k배면 힘은 k³배. */
export const windPowerRatio = (k: number) => k ** 3;

/** 그 시각 해 높이(도) → 태양광 한 줄. 해 높이는 계산값이고, 구름은 반영하지 않아요. */
export function solarState(at: Date, lat = 33.5, lng = 126.53): { elevation: number; text: string } {
  const elevation = (SunCalc.getPosition(at, lat, lng).altitude * 180) / Math.PI;
  const text = elevation <= 0 ? "해가 져서 태양광은 쉬어요" : elevation < 20 ? "해가 낮아서 태양광이 조금만 만들어요" : elevation < 40 ? "해가 꽤 높아서 태양광이 일해요" : "해가 높아서 태양광이 가장 많이 만들어요";
  return { elevation, text };
}
