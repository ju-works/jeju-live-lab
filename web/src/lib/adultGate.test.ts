import { describe, expect, it } from "vitest";
import { checkPin } from "./adultGate";
import { expectedHash, isDemoPin, isProductionEnv, pinIsConfigured, pinMatches, sha256Hex } from "./adultPin";

describe("어른 메뉴 비밀번호", () => {
  it("환경변수가 없으면 기본 비밀번호 0000", () => {
    expect(pinMatches("0000", expectedHash({}))).toBe(true);
    expect(pinMatches("0000", expectedHash({ ADULT_PIN: "  " }))).toBe(true);
    expect(pinMatches("0000", expectedHash({ ADULT_PIN: "test-1234" }))).toBe(false); // 지정하면 그 값이 우선
  });
  it("ADULT_PIN 또는 ADULT_PIN_SHA256 으로 맞춰 봐요", () => {
    const h = expectedHash({ ADULT_PIN: "test-1234" });
    expect(pinMatches("test-1234", h)).toBe(true);
    expect(pinMatches("test-1235", h)).toBe(false);
    const h2 = expectedHash({ ADULT_PIN: "x", ADULT_PIN_SHA256: sha256Hex("other").toUpperCase() });
    expect(pinMatches("other", h2)).toBe(true);
    expect(pinMatches("x", h2)).toBe(false);
  });
  it("화면은 서버 답을 ok · wrong · unset · offline 로 바꿔요", async () => {
    const reply = (body: object) => (async () => new Response(JSON.stringify(body))) as unknown as typeof fetch;
    expect(await checkPin("1", reply({ ok: true }))).toBe("ok");
    expect(await checkPin("1", reply({ ok: false }))).toBe("wrong");
    expect(await checkPin("1", reply({ ok: false, reason: "unset" }))).toBe("unset");
    const fail = (async () => {
      throw new Error("x");
    }) as unknown as typeof fetch;
    expect(await checkPin("1", fail)).toBe("offline");
  });
  it("비밀번호가 정해졌는지 확인해요(기본 0000 은 '정함'이 아님)", () => {
    expect(pinIsConfigured({})).toBe(false);
    expect(pinIsConfigured({ ADULT_PIN: "  " })).toBe(false);
    expect(pinIsConfigured({ ADULT_PIN: "test-1234" })).toBe(true);
    expect(pinIsConfigured({ ADULT_PIN_SHA256: sha256Hex("x") })).toBe(true);
  });
  it("ADULT_PIN_SHA256에 0000의 해시를 명시해도 정상 인증되고 시연용 PIN으로 표시돼요", () => {
    const demoHash = sha256Hex("0000");
    expect(pinIsConfigured({ ADULT_PIN_SHA256: demoHash })).toBe(true); // '정함' 취급이라 운영에서도 막히지 않음
    expect(pinMatches("0000", expectedHash({ ADULT_PIN_SHA256: demoHash }))).toBe(true);
    expect(isDemoPin({ ADULT_PIN_SHA256: demoHash })).toBe(true);
    expect(isDemoPin({})).toBe(true); // 설정 안 하면(개발 기본값) 역시 0000이라 시연용으로 표시
  });
  it("실제 비밀번호로 바꾸면 시연용 PIN 안내가 자동으로 꺼져요", () => {
    expect(isDemoPin({ ADULT_PIN: "real-password" })).toBe(false);
    expect(isDemoPin({ ADULT_PIN_SHA256: sha256Hex("real-password") })).toBe(false);
  });
  it("운영(Vercel production) 인지 판단해요", () => {
    expect(isProductionEnv({})).toBe(false);
    expect(isProductionEnv({ NODE_ENV: "development" })).toBe(false);
    expect(isProductionEnv({ NODE_ENV: "production" })).toBe(true);
    expect(isProductionEnv({ NODE_ENV: "production", VERCEL_ENV: "preview" })).toBe(false); // 미리보기 배포는 운영 아님
    expect(isProductionEnv({ VERCEL_ENV: "production" })).toBe(true);
  });
});
