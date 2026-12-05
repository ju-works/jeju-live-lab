// 3D 제주 "장소로 날아가기" — 도감 · 연구소 · 도전과 이어지는 자연 탐구 장소.
// 좌표는 공개된 대략 위치(소수 셋째 자리)이고 관광 안내가 아니라 "그 자리의 자연 · 데이터"를 보는 곳입니다.
import type { JejuNow } from "@/lib/now";
import { num, tideTrendLabel } from "@/lib/format";

export type Place = {
  id: string;
  name: string;
  lng: number;
  lat: number;
  /** 카메라가 얼마나 떨어져서 볼지(모델 단위) · 위에서 내려다보는 높이 */
  dist: number;
  lift: number;
  category: "산·오름" | "바다·섬" | "숲·생태" | "하늘·우주";
  feature: string;
  /** 이어지는 도감 장 id */
  chapter?: string;
  /** 도착하면 보여 줄 그 자리 값 한 줄. 값이 없으면 "—" */
  fact: (d: JejuNow | null) => string;
};

export const PLACES: Place[] = [
  { id: "hallasan", name: "한라산 백록담", category: "산·오름", feature: "높이에 따른 기온 차이", lng: 126.533, lat: 33.362, dist: 1.1, lift: 0.55, chapter: "korean-fir", fact: (d) => `꼭대기 기온 ${num(d?.layers.hallasan?.temp, "℃")}` },
  { id: "darangshi", name: "다랑쉬오름", category: "산·오름", feature: "오름 높이와 바람길", lng: 126.821, lat: 33.478, dist: 0.55, lift: 0.3, chapter: "oreum", fact: (d) => `바람 ${num(d?.layers.coast?.wind, " m/s")}` },
  { id: "seongsan", name: "성산일출봉", category: "산·오름", feature: "해 뜨는 시간과 바닷바람", lng: 126.942, lat: 33.458, dist: 0.6, lift: 0.3, chapter: "basalt-holes", fact: (d) => `해 뜸 ${d?.layers.sky?.sunrise ?? "—"}` },
  { id: "haenyeo", name: "해녀 바다 (구좌 해안)", category: "바다·섬", feature: "물 높이와 바다 흐름", lng: 126.86, lat: 33.526, dist: 0.6, lift: 0.22, chapter: "haenyeo-tide", fact: (d) => `물 높이 ${num(d?.layers.sea?.tide_cm, " cm", 0)} · ${tideTrendLabel(d?.layers.sea?.tide_trend)}` },
  { id: "windfarm", name: "바다 위 풍차 (한경 앞바다)", category: "바다·섬", feature: "바람과 에너지", lng: 126.163, lat: 33.346, dist: 0.6, lift: 0.22, chapter: "offshore-wind", fact: (d) => `바람 ${num(d?.layers.coast?.wind, " m/s")}` },
  { id: "gotjawal", name: "곶자왈 숲 (선흘)", category: "숲·생태", feature: "숲의 습도와 기온", lng: 126.71, lat: 33.516, dist: 0.55, lift: 0.3, chapter: "gotjawal", fact: (d) => `습도 ${num(d?.layers.coast?.humidity, "%", 0)}` },
  { id: "spring", name: "용천수 (곽지 해안)", category: "바다·섬", feature: "물과 바다 수온", lng: 126.305, lat: 33.451, dist: 0.55, lift: 0.22, chapter: "spring-water", fact: (d) => `바다 수온 ${num(d?.layers.sea?.water_temp, "℃")}` },
  { id: "seogwipo", name: "서귀포 바다 (노인성 보는 곳)", category: "하늘·우주", feature: "해 지는 시간과 별 관찰", lng: 126.56, lat: 33.24, dist: 0.7, lift: 0.25, chapter: "canopus", fact: (d) => `해 짐 ${d?.layers.sky?.sunset ?? "—"}` },
  { id: "space", name: "우주에서 내려다보기", category: "하늘·우주", feature: "우주 집의 높이", lng: 126.53, lat: 33.36, dist: 0, lift: 0, chapter: "iss-over-jeju", fact: (d) => `우주 집 높이 ${d?.layers.space ? `${Math.round(d.layers.space.iss.altitude_km)} km` : "—"}` },
  { id: "starlight", name: "별빛누리공원", category: "하늘·우주", feature: "별빛과 달 관찰 시간", lng: 126.545, lat: 33.448, dist: 0.55, lift: 0.3, chapter: "canopus", fact: (d) => `해 짐 ${d?.layers.sky?.sunset ?? "—"} · 달 나이 ${num(d?.layers.sky?.moon_age, "일")}` },
  { id: "aerospace", name: "제주항공우주박물관", category: "하늘·우주", feature: "우주 집과 위성의 움직임", lng: 126.335, lat: 33.307, dist: 0.6, lift: 0.3, chapter: "small-satellite", fact: (d) => `우주 집 높이 ${d?.layers.space ? `${Math.round(d.layers.space.iss.altitude_km)} km` : "—"}` },
  { id: "bijarim", name: "비자림", category: "숲·생태", feature: "숲의 온도와 습도", lng: 126.810, lat: 33.491, dist: 0.55, lift: 0.28, chapter: "korean-fir", fact: (d) => `습도 ${num(d?.layers.coast?.humidity, "%", 0)} · 기온 ${num(d?.layers.coast?.temp, "℃")}` },
  { id: "saryeoni", name: "사려니숲길", category: "숲·생태", feature: "숲 생태와 바람", lng: 126.628, lat: 33.440, dist: 0.6, lift: 0.3, chapter: "gotjawal", fact: (d) => `바람 ${num(d?.layers.coast?.wind, " m/s")} · 습도 ${num(d?.layers.coast?.humidity, "%", 0)}` },
  { id: "udo", name: "우도", category: "바다·섬", feature: "섬 바다의 수온과 물 높이", lng: 126.953, lat: 33.504, dist: 0.65, lift: 0.22, chapter: "haenyeo-tide", fact: (d) => `수온 ${num(d?.layers.sea?.water_temp, "℃")} · 물 높이 ${num(d?.layers.sea?.tide_cm, " cm", 0)}` },
  { id: "marado", name: "마라도", category: "바다·섬", feature: "섬 끝의 바람과 바다", lng: 126.268, lat: 33.119, dist: 0.65, lift: 0.22, chapter: "offshore-wind", fact: (d) => `바람 ${num(d?.layers.coast?.wind, " m/s")} · 수온 ${num(d?.layers.sea?.water_temp, "℃")}` },
  { id: "geomunoreum", name: "거문오름", category: "산·오름", feature: "오름 지형과 높이별 기온", lng: 126.714, lat: 33.455, dist: 0.55, lift: 0.32, chapter: "oreum", fact: (d) => `오름 바람 ${num(d?.layers.coast?.wind, " m/s")} · 한라산 ${num(d?.layers.hallasan?.temp, "℃")}` },
  { id: "saebyeoloreum", name: "새별오름", category: "산·오름", feature: "오름 능선의 바람길", lng: 126.357, lat: 33.366, dist: 0.55, lift: 0.3, chapter: "oreum", fact: (d) => `바람 ${num(d?.layers.coast?.wind, " m/s")} · 기온 ${num(d?.layers.coast?.temp, "℃")}` },
];

export const placeById = (id: string | null | undefined) => PLACES.find((p) => p.id === id) ?? null;
