// 어른 메뉴 비밀번호 확인. 화면(AdultGate)이 입력한 값을 보내면 서버 환경변수와 비교해 맞는지만 알려 줘요.
// 비밀번호 값은 응답 · 기록 어디에도 남기지 않아요.
// 운영(Vercel production)인데 ADULT_PIN(_SHA256)이 안 정해졌으면, 기본 0000 으로 열어 주지 않고 바로 막아요.
import { expectedHash, isProductionEnv, pinIsConfigured, pinMatches } from "@/lib/adultPin";

export async function POST(req: Request) {
  if (isProductionEnv(process.env) && !pinIsConfigured(process.env)) {
    return Response.json({ ok: false, reason: "unset" }, { headers: { "Cache-Control": "no-store" } });
  }
  const hash = expectedHash(process.env); // 개발 환경이고 환경변수가 없을 때만 기본 0000
  let pin = "";
  try {
    const body = (await req.json()) as { pin?: unknown };
    pin = typeof body.pin === "string" ? body.pin.slice(0, 64) : "";
  } catch {
    /* 잘못된 요청은 틀린 비밀번호로 봐요 */
  }
  const ok = pin.length > 0 && pinMatches(pin, hash);
  // 빠르게 여러 번 넣어 보기 어렵게 틀리면 살짝 늦게 답해요
  if (!ok) await new Promise((r) => setTimeout(r, 600));
  return Response.json({ ok }, { headers: { "Cache-Control": "no-store" } });
}
