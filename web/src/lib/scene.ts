// 실제 데이터 → 3D 장면의 움직임. 순수 함수라 화면 없이 테스트합니다.
// 원칙: 데이터가 없으면 "지어낸 값"으로 움직이지 않고, 멈추거나 기본 모습으로 둡니다.

/** 제주의 대표 지점(한라산 정상). 우주 집과의 거리를 잴 때 씁니다. */
export const JEJU = { lat: 33.3617, lng: 126.5292 };

/**
 * 풍속(m/s) → 풍차 날개가 1초에 도는 각도(라디안).
 * 실제 풍차는 바람이 약 3m/s 보다 약하면 서 있고, 세질수록 빨리 돕니다. 화면에서는 보기 좋게 줄였습니다.
 * 데이터가 없으면 0(멈춤) — 가짜로 돌리지 않습니다.
 */
export function windToSpin(windMs: number | null): number {
  if (windMs == null || windMs < 0) return 0;
  const CUT_IN = 3; // 이보다 약하면 서 있음
  if (windMs < CUT_IN) return 0.15; // 아주 천천히 흔들리듯
  return Math.min(8, 0.6 + (windMs - CUT_IN) * 0.6);
}

/**
 * 조위(cm) → 바다를 올릴 높이(모델 단위). 제주항 조위는 대략 0~300cm 사이라 그 범위를 작게 줄여 보여 줍니다.
 * 모델의 바다는 받침 바로 위에 있어서 더 내리면 받침에 가려 사라집니다. 그래서 0(가장 낮은 물)부터 올리기만 합니다.
 * 데이터가 없으면 0(모델 기본 높이).
 */
export function tideToSeaY(tideCm: number | null): number {
  if (tideCm == null) return 0;
  const clamped = Math.min(300, Math.max(0, tideCm));
  // 실제 3m 는 모델에서 너무 작아 보이지 않으므로 크게 과장합니다(화면 설명에도 적음).
  return (clamped / 300) * 0.012; // 0 ~ +0.012
}

/** 한라산이 영하면 꼭대기에 눈을 덮습니다. 데이터가 없으면 덮지 않습니다. */
export function hasSnow(hallasanTemp: number | null): boolean {
  return hallasanTemp != null && hallasanTemp <= 0;
}

const R = 6371; // 지구 반지름 km
const rad = (d: number) => (d * Math.PI) / 180;

/** 두 지점 사이 거리(km) — 하버사인 공식. */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** a 에서 b 를 볼 때의 방향(도, 북쪽 0 · 동쪽 90). */
export function bearingDeg(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const y = Math.sin(rad(b.lng - a.lng)) * Math.cos(rad(b.lat));
  const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lng - a.lng));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

/**
 * 우주 집이 제주 하늘 위(지평선 위)에 있는지. 높이 h 에서 보이는 지표 반경은 R·acos(R/(R+h)) 입니다.
 * (해가 진 뒤 맨눈으로 보이는지는 별개 — 여기서는 "하늘 위에 있는지"만 셉니다)
 */
export function issAboveJeju(iss: { lat: number; lon: number; altitude_km: number }): boolean {
  const reach = R * Math.acos(R / (R + iss.altitude_km));
  return distanceKm(JEJU, { lat: iss.lat, lng: iss.lon }) <= reach;
}

/** 제주에서 올려다본 우주 집의 높이 각도(도). 0 이면 지평선, 90 이면 머리 꼭대기. */
export function issElevationDeg(iss: { lat: number; lon: number; altitude_km: number }): number {
  const theta = distanceKm(JEJU, { lat: iss.lat, lng: iss.lon }) / R; // 지구 중심에서 본 벌어진 각
  return (Math.atan2(Math.cos(theta) - R / (R + iss.altitude_km), Math.sin(theta)) * 180) / Math.PI;
}

/** 해의 높이(도) → 얼마나 낮인지(0 밤 ~ 1 낮). 해가 지평선 아래 6도~위 6도 사이에서 서서히 바뀝니다(박명). */
export function daynessFromSun(altitudeDeg: number): number {
  return Math.min(1, Math.max(0, (altitudeDeg + 6) / 12));
}

/** 달의 나이(일) → 위상(0 삭 · 0.5 보름 · 1 다음 삭). 한 달은 약 29.53일. */
export function moonPhase(moonAge: number): number {
  return (((moonAge % 29.53) + 29.53) % 29.53) / 29.53;
}

/** 16방위 한글 이름. */
export function compassName(deg: number): string {
  const names = ["북", "북북동", "북동", "동북동", "동", "동남동", "남동", "남남동", "남", "남남서", "남서", "서남서", "서", "서북서", "북서", "북북서"];
  return names[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16];
}

/** 카메라 시점 네 곳: 바다 → 오름 → 한라산 → 우주. 위치와 바라보는 곳(모델 좌표). */
export type ViewpointId = "sea" | "oreum" | "hallasan" | "space";
export const VIEWPOINTS: Record<ViewpointId, { label: string; altitude: string; position: [number, number, number]; target: [number, number, number] }> = {
  // 모델 좌표: 한라산 꼭대기는 (x -0.22, z -0.02) 쯤, 높이 약 0.55
  sea: { label: "바다에서", altitude: "0m", position: [0.9, 0.06, 4.2], target: [-0.2, 0.22, 0] },
  oreum: { label: "오름에서", altitude: "약 300m", position: [3.4, 0.55, 2.3], target: [-0.3, 0.18, 0] },
  hallasan: { label: "한라산에서", altitude: "1,947m", position: [-0.24, 0.68, 0.12], target: [0.5, 0.3, 1.4] }, // 꼭대기 바로 위에서 서귀포 쪽 바다를 내려다봄
  space: { label: "우주에서", altitude: "400km ~", position: [0, 9.5, 2.2], target: [0, 0, 0] },
};

/**
 * 하늘 상태 코드 → 구름 양(0~1). 기상청 기준 전운량: 맑음 0~5할 · 구름많음 6~8할 · 흐림 9~10할.
 * 각 구간의 가운데쯤으로 그립니다. 데이터가 없으면 0(구름을 지어내지 않음).
 */
export function cloudAmount(skyCode: number | null | undefined): number {
  if (skyCode === 1) return 0.25;
  if (skyCode === 3) return 0.7;
  if (skyCode === 4) return 0.95;
  return 0;
}

/**
 * 바람 → 구름이 흘러가는 방향과 빠르기(모델 단위/초). 기상청 풍향은 "바람이 불어오는 쪽"이라
 * 구름은 그 반대쪽으로 갑니다. 화면에서는 보기 좋게 느리게 줄였습니다. 데이터가 없으면 멈춤.
 */
export function cloudDrift(windDirDeg: number | null | undefined, windMs: number | null | undefined): { x: number; z: number } {
  if (windDirDeg == null || windMs == null) return { x: 0, z: 0 };
  const toward = ((windDirDeg + 180) * Math.PI) / 180; // 불어 가는 쪽(북 0 · 동 90)
  const speed = Math.min(windMs, 20) * 0.004;
  return { x: Math.sin(toward) * speed, z: -Math.cos(toward) * speed };
}
