// 3D 제주 모델(수업 자료의 fantasy_jeju.glb)에 쓰는 좌표 계산. 순수 함수라 화면 없이 테스트합니다.
// 아래 숫자는 수업 자료 web/src/lib/fantasyMap.ts · tools/make_fantasy_jeju.py 와 같아야 제자리에 섭니다.

/** 모델이 담고 있는 네모(우도 · 마라도 포함). */
export const BOUNDS = { west: 126.08, east: 127.02, south: 33.1, north: 33.62 };
/** 모델의 가로(동서) 길이. */
export const SIZE_X = 10;
/** 모델의 세로(남북) 길이 — 실제 거리 비율대로 줄였습니다. */
export const SIZE_Z =
  (SIZE_X * ((BOUNDS.north - BOUNDS.south) * 110.9)) /
  ((BOUNDS.east - BOUNDS.west) * 111.32 * Math.cos((((BOUNDS.south + BOUNDS.north) / 2) * Math.PI) / 180));
/** 모델에서 한라산 꼭대기 높이(수업 자료의 PEAK_Z). 실제보다 여섯 배쯤 과장되어 있습니다. */
export const PEAK_Y = 1.25;
/** 모델 파일 주소(web/public/models). */
export const MODEL_URL = "/models/fantasy_jeju.glb";

/** 경도 · 위도 → 모델 안의 자리. 동쪽이 +x, 북쪽이 -z 입니다(Three.js 에서 -z 가 화면 안쪽). */
export function lngLatToModel(lng: number, lat: number): { x: number; z: number } {
  const x = ((lng - BOUNDS.west) / (BOUNDS.east - BOUNDS.west) - 0.5) * SIZE_X;
  const north = ((lat - BOUNDS.south) / (BOUNDS.north - BOUNDS.south) - 0.5) * SIZE_Z;
  return { x, z: north === 0 ? 0 : -north };
}

/** 세로로 긴 화면(휴대폰)에서는 카메라를 뒤로 물려 섬 전체가 보이게 합니다. */
export function cameraPullBack(aspect: number): number {
  return Math.min(2.4, Math.max(1, 1.2 / aspect));
}
