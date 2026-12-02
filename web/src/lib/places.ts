// 3D 제주 "장소로 날아가기" — 도감 · 연구소 · 도전과 이어지는 자연 탐구 장소 9곳.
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
  /** 이어지는 도감 장 id */
  chapter?: string;
  /** 도착하면 보여 줄 그 자리 값 한 줄. 값이 없으면 "—" */
  fact: (d: JejuNow | null) => string;
};

export const PLACES: Place[] = [
  { id: "hallasan", name: "한라산 백록담", lng: 126.533, lat: 33.362, dist: 1.1, lift: 0.55, chapter: "korean-fir", fact: (d) => `꼭대기 기온 ${num(d?.layers.hallasan?.temp, "℃")}` },
  { id: "darangshi", name: "다랑쉬오름", lng: 126.821, lat: 33.478, dist: 0.55, lift: 0.3, chapter: "oreum", fact: (d) => `바람 ${num(d?.layers.coast?.wind, " m/s")}` },
  { id: "seongsan", name: "성산일출봉", lng: 126.942, lat: 33.458, dist: 0.6, lift: 0.3, chapter: "basalt-holes", fact: (d) => `해 뜸 ${d?.layers.sky?.sunrise ?? "—"}` },
  { id: "haenyeo", name: "해녀 바다 (구좌 해안)", lng: 126.86, lat: 33.526, dist: 0.6, lift: 0.22, chapter: "haenyeo-tide", fact: (d) => `물 높이 ${num(d?.layers.sea?.tide_cm, " cm", 0)} · ${tideTrendLabel(d?.layers.sea?.tide_trend)}` },
  { id: "windfarm", name: "바다 위 풍차 (한경 앞바다)", lng: 126.163, lat: 33.346, dist: 0.6, lift: 0.22, chapter: "offshore-wind", fact: (d) => `바람 ${num(d?.layers.coast?.wind, " m/s")}` },
  { id: "gotjawal", name: "곶자왈 숲 (선흘)", lng: 126.71, lat: 33.516, dist: 0.55, lift: 0.3, chapter: "gotjawal", fact: (d) => `습도 ${num(d?.layers.coast?.humidity, "%", 0)}` },
  { id: "spring", name: "용천수 (곽지 해안)", lng: 126.305, lat: 33.451, dist: 0.55, lift: 0.22, chapter: "spring-water", fact: (d) => `바다 수온 ${num(d?.layers.sea?.water_temp, "℃")}` },
  { id: "seogwipo", name: "서귀포 바다 (노인성 보는 곳)", lng: 126.56, lat: 33.24, dist: 0.7, lift: 0.25, chapter: "canopus", fact: (d) => `해 짐 ${d?.layers.sky?.sunset ?? "—"}` },
  { id: "space", name: "우주에서 내려다보기", lng: 126.53, lat: 33.36, dist: 0, lift: 0, chapter: "iss-over-jeju", fact: (d) => `우주 집 높이 ${d?.layers.space ? `${Math.round(d.layers.space.iss.altitude_km)} km` : "—"}` },
];

export const placeById = (id: string | null | undefined) => PLACES.find((p) => p.id === id) ?? null;
