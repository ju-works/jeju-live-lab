// 어른 메뉴 비밀번호 확인(서버에서만 실행). 비밀번호는 코드에 넣지 않고 서버 환경변수에서 읽어요.
//   ADULT_PIN        : 비밀번호 그대로 (web/.env.local 또는 Vercel 환경변수. NEXT_PUBLIC_ 을 붙이지 않아서 화면 코드에는 안 들어가요)
//   ADULT_PIN_SHA256 : 또는 비밀번호의 SHA-256 값(16진수 64자). 둘 다 있으면 이쪽을 써요.
import { createHash, timingSafeEqual } from "node:crypto";

export const sha256Hex = (s: string) => createHash("sha256").update(s, "utf8").digest("hex");

/** 설정된 비밀번호의 SHA-256 값. 설정이 없으면 null */
export function expectedHash(env: Record<string, string | undefined>): string | null {
  const h = env.ADULT_PIN_SHA256?.trim().toLowerCase();
  if (h && /^[0-9a-f]{64}$/.test(h)) return h;
  const pin = env.ADULT_PIN?.trim();
  return pin ? sha256Hex(pin) : null;
}

/** 입력한 비밀번호가 맞는지(시간 차로 알아내지 못하게 같은 길이 해시끼리 비교) */
export function pinMatches(input: string, hash: string): boolean {
  const a = Buffer.from(sha256Hex(input.trim()), "hex");
  const b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
