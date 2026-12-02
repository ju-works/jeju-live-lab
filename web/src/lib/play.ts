// 놀이 계산. 순수 함수라 화면 없이 테스트합니다.

/** 마이크 소리 크기(RMS, 0~1) → 놀이용 입김 세기(0~1). 작은 잡음은 0, 크게 불수록 1에 가깝게. */
export function breathLevel(rms: number, noiseFloor = 0.02, full = 0.25): number {
  if (!Number.isFinite(rms) || rms <= noiseFloor) return 0;
  return Math.min(1, (rms - noiseFloor) / (full - noiseFloor));
}

/** 입김 세기(0~1) → 풍차가 1초에 도는 각도(라디안). 3D 풍차(windToSpin)와 같은 0~8 범위. */
export function breathToSpin(level: number): number {
  return Math.max(0, Math.min(1, level)) * 8;
}

/** 지금 돌던 속도에서 목표 속도로 부드럽게 따라가기(날개가 갑자기 서지 않게). dt 는 초. */
export function easeSpin(current: number, target: number, dt: number): number {
  const k = target > current ? 6 : 1.2; // 빨라질 땐 빠르게, 느려질 땐 천천히
  return current + (target - current) * Math.min(1, k * dt);
}

/** 놀이용 입김 이름(실제 풍속이 아니라 소리 크기로 정한 이름). */
export function breathName(level: number): string {
  if (level <= 0) return "조용해요";
  if (level < 0.35) return "살랑 입김";
  if (level < 0.7) return "솔솔 입김";
  return "쌩쌩 입김!";
}
