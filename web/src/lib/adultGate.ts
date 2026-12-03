// 어른 확인 문(AdultGate) 규칙. 비밀번호 비교는 서버(/api/adult, lib/adultPin.ts)에서만 해요.

/** 세 번 틀리면 잠깐(30초) 쉬었다가 다시 */
export const MAX_TRIES = 3;
export const WAIT_MS = 30_000;

export type PinResult = "ok" | "wrong" | "unset" | "offline";

/** 서버에 비밀번호가 맞는지 물어봐요. fetcher 는 시험할 때 바꿔 넣어요. */
export async function checkPin(pin: string, fetcher: typeof fetch = fetch): Promise<PinResult> {
  try {
    const res = await fetcher("/api/adult", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin }) });
    const data = (await res.json()) as { ok?: boolean; reason?: string };
    if (data.reason === "unset") return "unset";
    return data.ok ? "ok" : "wrong";
  } catch {
    return "offline";
  }
}
