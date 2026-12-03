// 서버(api)를 부르는 곳은 이 파일 하나뿐입니다. 화면 파일에서 fetch 를 직접 부르지 않습니다.
// (수업 자료와 같은 층: app → hooks → lib/api.ts → 서버)
import type { JejuNow } from "@/lib/now";
import type { DiaryEntry } from "@/lib/diary";
import type { Tle } from "@/lib/passes";

const LOCAL = /^(localhost|127\.0\.0\.1)$/;
/** 서버 주소가 localhost 인데 화면을 다른 주소(에뮬레이터 10.0.2.2 · 같은 와이파이의 PC 주소)로 열었으면,
 *  그 기기에서 localhost 는 자기 자신이라 서버에 닿지 못해 데모로 바뀌어요. 그래서 화면을 연 주소로 바꿔 불러요. */
export function resolveApiUrl(raw: string, pageHost?: string): string {
  try {
    const u = new URL(raw);
    if (pageHost && LOCAL.test(u.hostname) && !LOCAL.test(pageHost)) u.hostname = pageHost;
    return u.toString().replace(/\/$/, "");
  } catch {
    return raw.replace(/\/$/, "");
  }
}

/** 서버 주소. 비밀 값이 아니라서 NEXT_PUBLIC_ 으로 둡니다. */
export const API_URL = resolveApiUrl(process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000", typeof window !== "undefined" ? window.location.hostname : undefined);

export async function fetchNow(signal?: AbortSignal): Promise<JejuNow> {
  const response = await fetch(`${API_URL}/now`, { signal, cache: "no-store" });
  if (!response.ok) throw new Error(`서버가 ${response.status} 로 답했어요.`);
  return (await response.json()) as JejuNow;
}

/** 데모 모드를 켜 둘지(서버 없이 배포할 때 NEXT_PUBLIC_DEMO=1). */
export const DEMO_ONLY = process.env.NEXT_PUBLIC_DEMO === "1";

/** 서버가 꺼져 있을 때 보여 줄 데모 데이터: 2026-12-01 에 실제로 받은 응답을 서버와 같은 방법으로 읽은 값. */
export async function fetchDemo(signal?: AbortSignal): Promise<JejuNow> {
  const response = await fetch("/demo/now.json", { signal });
  if (!response.ok) throw new Error(`데모 데이터를 읽지 못했어요 (${response.status}).`);
  return (await response.json()) as JejuNow;
}

/** 우주정거장 궤도 요소(TLE). 서버가 Where the ISS at 에서 받아 6시간 저장합니다. */
export async function fetchTle(signal?: AbortSignal): Promise<Tle> {
  const response = await fetch(`${API_URL}/space/tle`, { signal, cache: "no-store" });
  if (!response.ok) throw new Error(`서버가 ${response.status} 로 답했어요.`);
  return (await response.json()) as Tle;
}

/** 데모용 궤도 요소: 2026-12-01 에 실제로 받은 값. */
export async function fetchDemoTle(signal?: AbortSignal): Promise<Tle> {
  const response = await fetch("/demo/iss_tle.json", { signal });
  if (!response.ok) throw new Error(`데모 궤도 요소를 읽지 못했어요 (${response.status}).`);
  return (await response.json()) as Tle;
}

// ── 학급 코드 (서버에 저장. 데모 모드에서는 서버가 없어서 쓸 수 없음) ──────────────

export type ClassInfo = { code: string; name: string };
export type NewClass = ClassInfo & { teacher_key: string };
export type ClassDiary = ClassInfo & { entries: (DiaryEntry & { nickname: string })[] };

/** 서버 오류 문장(detail)을 그대로 보여 줍니다. 서버에 닿지 못하면 쉬운 말로. */
async function call<T>(path: string, init?: RequestInit): Promise<T> {
  if (DEMO_ONLY) throw new Error("데모 화면에서는 서버가 없어서 학급 코드를 쓸 수 없어요.");
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { cache: "no-store", ...init });
  } catch {
    throw new Error("서버에 닿지 못했어요. 서버가 켜져 있는지 선생님께 여쭤봐요.");
  }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof body.detail === "string" ? body.detail : `서버가 ${response.status} 로 답했어요.`);
  return body as T;
}

const json = (method: string, data: unknown, headers: Record<string, string> = {}): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json", ...headers },
  body: JSON.stringify(data),
});

export const createClass = (name: string) => call<NewClass>("/class", json("POST", { name }));
export const getClass = (code: string) => call<ClassInfo>(`/class/${encodeURIComponent(code)}`);
export const submitClassDiary = (code: string, nickname: string, entry: DiaryEntry) =>
  call<{ ok: true }>(`/class/${encodeURIComponent(code)}/diary`, json("POST", { nickname, entry }));
export const fetchClassDiary = (code: string, key: string) =>
  call<ClassDiary>(`/class/${encodeURIComponent(code)}/diary`, { headers: { "X-Teacher-Key": key } });
/** 선생님: 아이 별명 하나의 보호자 초대 코드 */
export const familyInvite = (code: string, key: string, nickname: string) =>
  call<{ code: string; nickname: string; invite: string }>(`/class/${encodeURIComponent(code)}/family/${encodeURIComponent(nickname)}/invite`, { headers: { "X-Teacher-Key": key } });
/** 보호자: 학급 코드 + 아이 별명 + 초대 코드로 그 아이 기록만 */
export const fetchFamilyDiary = (code: string, nickname: string, invite: string) =>
  call<ClassInfo & { nickname: string; entries: DiaryEntry[] }>(`/class/${encodeURIComponent(code)}/family`, json("POST", { nickname, invite }));
export const deleteClassEntry = (code: string, key: string, nickname: string, date: string) =>
  call<{ ok: true }>(`/class/${encodeURIComponent(code)}/diary/${encodeURIComponent(nickname)}/${date}`, { method: "DELETE", headers: { "X-Teacher-Key": key } });

// ── AI 말투 다듬기 (서버가 Gemini 답을 검사하고, 키가 없거나 실패하면 원래 문장을 돌려줌) ──
export type Polished = { mode: "ai" | "rule"; reason?: string; items: { id: string; text: string; polished: boolean }[] };
export const polishCards = (age: string, items: { id: string; text: string }[]) => call<Polished>("/ai/polish", json("POST", { age, items }));
