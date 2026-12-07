import { afterEach, describe, expect, it, vi } from "vitest";
import { aiHelper, endAdultSession, getAdultSession, HELPER_TIP, helperFallback, resolveApiUrl, startTeacherSession } from "./api";

describe("서버 주소", () => {
  it("PC 브라우저(localhost)는 그대로", () => {
    expect(resolveApiUrl("http://localhost:8100", "localhost")).toBe("http://localhost:8100");
    expect(resolveApiUrl("http://localhost:8100/")).toBe("http://localhost:8100");
  });
  it("앱 · 에뮬레이터(10.0.2.2)에서 연 화면은 그 주소의 서버로", () => {
    expect(resolveApiUrl("http://localhost:8100", "10.0.2.2")).toBe("http://10.0.2.2:8100");
    expect(resolveApiUrl("http://127.0.0.1:8100", "192.168.0.5")).toBe("http://192.168.0.5:8100");
  });
  it("배포 서버 주소는 바꾸지 않아요", () => {
    expect(resolveApiUrl("https://api.example.org", "jeju-live-lab.vercel.app")).toBe("https://api.example.org");
  });
});

describe("AI 도우미 카드(채팅 아님)", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("서버에도 못 닿으면 사실 문장으로 정해진 카드", () => {
    const c = helperFallback("wonder", "오름은 무엇일까?", ["오름은 작은 화산이에요.", "한라산 둘레에 많아요.", "셋째 줄"], "꺼짐");
    expect(c).toEqual({ mode: "rule", reason: "꺼짐", title: "오름은 무엇일까?", body: "오름은 작은 화산이에요. 한라산 둘레에 많아요.", tip: HELPER_TIP.wonder });
    expect(helperFallback("note", "", ["가".repeat(300)], "").body.length).toBeLessThanOrEqual(120);
  });
  it("보내는 것은 종류 · 친구 · 주제 · 사실 4줄뿐(키 없음)", async () => {
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify({ mode: "rule", reason: "키가 없어요", title: "t", body: "b", tip: "p" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await aiHelper({ kind: "note", mascot: "camellia", topic: "관찰", facts: ["1", "2", "3", "4", "5"] });
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toMatch(/\/ai\/helper$/);
    const body = JSON.parse(String(init?.body));
    expect(Object.keys(body).sort()).toEqual(["facts", "kind", "mascot", "topic"]);
    expect(body.facts).toHaveLength(4);
    expect(JSON.stringify(init)).not.toMatch(/GEMINI|api[_-]?key/i);
  });
});

describe("어른 서버 세션", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("로그인과 세션 요청에 보호 쿠키를 포함해요", async () => {
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) =>
      new Response(JSON.stringify({ ok: true, role: "teacher", class_code: "ABC123", display_name: "선생님" }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await startTeacherSession("ABC123", "teacher-key");
    expect(fetchMock.mock.calls[0][1]?.credentials).toBe("include");
    expect(String(fetchMock.mock.calls[0][0])).toMatch(/\/auth\/teacher$/);
    await getAdultSession();
    expect(fetchMock.mock.calls[1][1]?.credentials).toBe("include");
    expect(String(fetchMock.mock.calls[1][0])).toMatch(/\/auth\/me$/);
    await endAdultSession();
    expect(String(fetchMock.mock.calls[2][0])).toMatch(/\/auth\/logout$/);
  });
});
