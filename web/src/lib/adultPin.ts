// 어른 메뉴 비밀번호 확인(서버에서만 실행). 비밀번호는 코드에 넣지 않고 서버 환경변수에서 읽어요.
//   ADULT_PIN        : 비밀번호 그대로 (web/.env.local 또는 Vercel 환경변수. NEXT_PUBLIC_ 을 붙이지 않아서 화면 코드에는 안 들어가요)
//   ADULT_PIN_SHA256 : 또는 비밀번호의 SHA-256 값(16진수 64자). 둘 다 있으면 이쪽을 써요.
//   둘 다 없으면 기본 비밀번호 0000 (교실 시연용. 실제로 쓸 때는 환경변수로 바꿔 주세요).
import { createHash, timingSafeEqual } from "node:crypto";

export const sha256Hex = (s: string) => createHash("sha256").update(s, "utf8").digest("hex");
export const DEFAULT_PIN = "0000";

/** ADULT_PIN 또는 ADULT_PIN_SHA256 이 실제로 정해져 있는지(기본 0000 이 아닌지) */
export function pinIsConfigured(env: Record<string, string | undefined>): boolean {
  const h = env.ADULT_PIN_SHA256?.trim().toLowerCase();
  if (h && /^[0-9a-f]{64}$/.test(h)) return true;
  return !!env.ADULT_PIN?.trim();
}

/** 쓸 비밀번호의 SHA-256 값. 환경변수가 없으면 기본 0000(개발용) */
export function expectedHash(env: Record<string, string | undefined>): string {
  const h = env.ADULT_PIN_SHA256?.trim().toLowerCase();
  if (h && /^[0-9a-f]{64}$/.test(h)) return h;
  const pin = env.ADULT_PIN?.trim();
  return sha256Hex(pin || DEFAULT_PIN);
}

/** 지금 설정된 비밀번호가 시연용 기본값(0000)인지. 실제 비밀번호로 바꾸면 자동으로 false 가 됩니다. */
export function isDemoPin(env: Record<string, string | undefined>): boolean {
  return expectedHash(env) === sha256Hex(DEFAULT_PIN);
}

/** 운영(Vercel production) 환경인지. 로컬 `next dev`·미리보기 배포는 아님 */
export function isProductionEnv(env: Record<string, string | undefined>): boolean {
  if (env.VERCEL_ENV) return env.VERCEL_ENV === "production";
  return env.NODE_ENV === "production";
}

/** 입력한 비밀번호가 맞는지(시간 차로 알아내지 못하게 같은 길이 해시끼리 비교) */
export function pinMatches(input: string, hash: string): boolean {
  const a = Buffer.from(sha256Hex(input.trim()), "hex");
  const b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
