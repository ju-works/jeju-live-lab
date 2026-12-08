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
export const API_URL = resolveApiUrl(process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8100", typeof window !== "undefined" ? window.location.hostname : undefined);

export async function fetchNow(signal?: AbortSignal): Promise<JejuNow> {
  const response = await fetch(`${API_URL}/now`, { signal, cache: "no-store" });
  if (!response.ok) throw new Error(`서버가 ${response.status} 로 답했어요.`);
  return (await response.json()) as JejuNow;
}

export type AsosHistoryRecord = { observed_at: string; temp: number | null; wind_dir: number | null; wind: number | null; humidity: number | null; rain: number | null; solar: number | null; cloud: number | null; source: string };
export type AsosHistoryResponse = { date: string; status: string; records: AsosHistoryRecord[]; error?: string };
export async function fetchAsosHistory(day: string, signal?: AbortSignal): Promise<AsosHistoryResponse> {
  const response = await fetch(`${API_URL}/now/history?day=${encodeURIComponent(day)}`, { signal, cache: "no-store" });
  if (!response.ok) throw new Error(`과거 관측을 불러오지 못했어요 (${response.status}).`);
  return (await response.json()) as AsosHistoryResponse;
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

export type AdultSession = { role: "teacher" | "guardian" | "admin"; class_code?: string; nickname?: string; display_name: string };
type SessionLogin = { ok: true; role: AdultSession["role"] };

async function authCall<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, { cache: "no-store", credentials: "include", ...init });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof body.detail === "string" ? body.detail : `서버가 ${response.status} 로 답했어요.`);
  return body as T;
}

export const startTeacherSession = (code: string, teacherKey: string) =>
  authCall<SessionLogin>("/auth/teacher", json("POST", { code, teacher_key: teacherKey }));
export const startGuardianSession = (code: string, nickname: string, invite: string) =>
  authCall<SessionLogin>("/auth/guardian", json("POST", { code, nickname, invite }));
export const startAdminSession = (secret: string) => authCall<SessionLogin>("/auth/admin", json("POST", { secret }));
export const getAdultSession = () => authCall<AdultSession>("/auth/me");
export const endAdultSession = () => authCall<{ ok: true }>("/auth/logout", { method: "POST" });

export type BoardCategory = "feature" | "bug" | "content" | "other";
export type BoardStatus = "received" | "reviewing" | "planned" | "done" | "declined";
export type BoardVisibility = "public" | "private";
export type BoardPost = {
  id: string; title: string; body: string; category: BoardCategory; visibility: BoardVisibility; status: BoardStatus;
  pinned?: boolean; official_post?: boolean;
  author_name: string; author_id?: string; created_at: string; updated_at: string; likes_count: number;
  comments_count: number; liked_by_me: boolean; hidden: boolean; is_author: boolean;
};
export type BoardComment = {
  id: string; post_id: string; parent_id: string | null; body: string; author_name: string;
  author_id?: string; official: boolean; created_at: string; hidden: boolean; is_author: boolean;
};
export type BoardPage = { items: BoardPost[]; next_cursor: string | null };
export async function fetchBoardPosts(filters: { q?: string; category?: string; status?: string; visibility?: string; limit?: number; cursor?: string } = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value !== undefined && value !== "") query.set(key, String(value));
  return authCall<BoardPage>(`/board/posts?${query}`);
}
export const getBoardPost = (id: string) => authCall<BoardPost>(`/board/posts/${encodeURIComponent(id)}`);
export const createBoardPost = (post: Pick<BoardPost, "title" | "body" | "category" | "visibility">) =>
  authCall<BoardPost>("/board/posts", json("POST", post));
export const updateBoardPost = (id: string, post: Pick<BoardPost, "title" | "body" | "category" | "visibility">) =>
  authCall<BoardPost>(`/board/posts/${encodeURIComponent(id)}`, json("PATCH", post));
export const deleteBoardPost = (id: string) => authCall<{ ok: true }>(`/board/posts/${encodeURIComponent(id)}`, { method: "DELETE" });
export const fetchBoardComments = async (id: string) => (await authCall<{ items: BoardComment[] }>(`/board/posts/${encodeURIComponent(id)}/comments`)).items;
export const addBoardComment = (id: string, body: string, parent_id = "") =>
  authCall<BoardComment>(`/board/posts/${encodeURIComponent(id)}/comments`, json("POST", { body, parent_id }));
export const setBoardLike = (id: string, liked: boolean) =>
  authCall<{ liked: boolean; likes_count: number }>(`/board/posts/${encodeURIComponent(id)}/likes`, { method: liked ? "POST" : "DELETE" });
export const setBoardStatus = (id: string, status: BoardStatus) =>
  authCall<BoardPost>(`/board/admin/posts/${encodeURIComponent(id)}/status`, json("POST", { status }));
export const setBoardPostHidden = (id: string, hidden: boolean) =>
  authCall<BoardPost>(`/board/admin/posts/${encodeURIComponent(id)}/${hidden ? "hide" : "restore"}`, { method: "POST" });
export const setBoardCommentHidden = (postId: string, commentId: string, hidden: boolean) =>
  authCall<BoardComment>(`/board/admin/posts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}/${hidden ? "hide" : "restore"}`, { method: "POST" });
export const sendOfficialBoardAnswer = (id: string, body: string) =>
  authCall<BoardComment>(`/board/admin/posts/${encodeURIComponent(id)}/official-answer`, json("POST", { body }));
export type OfficialAnswerDraft = { mode: "ai" | "rule"; reason: string; draft: string };
export const draftOfficialBoardAnswer = (id: string) =>
  authCall<OfficialAnswerDraft>(`/board/admin/posts/${encodeURIComponent(id)}/official-answer/draft`, { method: "POST" });
export const restrictBoardUser = (user_id: string, restricted: boolean) =>
  authCall<{ ok: true; restricted: boolean }>(`/board/admin/users/${restricted ? "block" : "unblock"}`, json("POST", { user_id }));
export const pinBoardPost = (id: string, pinned: boolean) =>
  authCall<BoardPost>(`/board/admin/posts/${encodeURIComponent(id)}/${pinned ? "pin" : "unpin"}`, { method: "POST" });
export const seedBoardPosts = () =>
  authCall<{ seeded: boolean; reason?: string; count?: number }>("/board/admin/seed", { method: "POST" });
export async function fetchBoardNotices(): Promise<Pick<BoardPost, "id" | "title" | "body" | "category" | "author_name" | "created_at" | "likes_count" | "comments_count">[]> {
  if (DEMO_ONLY) return [];
  try {
    const res = await fetch(`${API_URL}/board/notices`, { cache: "no-store" });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export const createClass = (name: string) => call<NewClass>("/class", json("POST", { name }));
export const getClass = (code: string) => call<ClassInfo>(`/class/${encodeURIComponent(code)}`);
export const submitClassDiary = (code: string, nickname: string, entry: DiaryEntry) =>
  call<{ ok: true }>(`/class/${encodeURIComponent(code)}/diary`, json("POST", { nickname, entry }));
export type VoteKey = "calm" | "mid" | "strong";
export type VoteCounts = { date: string; counts: Record<VoteKey, number>; total: number };
export const submitVote = (code: string, nickname: string, pick: VoteKey) =>
  call<{ ok: true }>(`/class/${encodeURIComponent(code)}/vote`, json("POST", { nickname, pick }));
export const getVotes = (code: string) => call<VoteCounts>(`/class/${encodeURIComponent(code)}/vote`);
export const getTree = (code: string) => call<{ oranges: number }>(`/class/${encodeURIComponent(code)}/tree`);
export type PraiseKey = "look" | "question" | "idea" | "brave";
/** 선생님: 칭찬 스티커 붙이기(정해진 4가지만) */
export const addPraise = (code: string, key: string, nickname: string, date: string, sticker: PraiseKey) =>
  call<{ ok: true }>(`/class/${encodeURIComponent(code)}/praise`, json("POST", { nickname, date, sticker }, { "X-Teacher-Key": key }));
/** 아이: 내가 받은 칭찬 스티커 수 */
export const getPraise = (code: string, nickname: string) =>
  call<{ stickers: Record<PraiseKey, number> }>(`/class/${encodeURIComponent(code)}/praise/${encodeURIComponent(nickname)}`);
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

/** AI 도우미 카드(채팅 아님). 서버 /ai/helper 가 facts 안에서만 {제목 · 설명 · 팁} 을 만들어요. */
export type HelperKind = "note" | "book" | "wonder";
export type HelperCardData = { mode: "ai" | "rule"; reason: string; title: string; body: string; tip: string };
export const aiHelper = (req: { kind: HelperKind; mascot: string; topic: string; facts: string[] }) =>
  call<HelperCardData>("/ai/helper", json("POST", { ...req, facts: req.facts.slice(0, 4) }));

/** 서버에도 닿지 못할 때 화면이 직접 만드는 정해진 카드(서버의 helper.fallback 과 같은 규칙). */
export const HELPER_TIP: Record<HelperKind, string> = {
  note: "내일도 같은 시각에 재 보면 달라진 점이 보여!",
  book: "오늘 제주 값과 이어서 한 번 더 살펴보자!",
  wonder: "더 궁금하면 선생님께 같이 물어보자!",
};
export function helperFallback(kind: HelperKind, topic: string, facts: string[], reason: string): HelperCardData {
  const body = facts.slice(0, 2).join(" ");
  return { mode: "rule", reason, title: (topic || "오늘의 탐구").slice(0, 24), body: body.length > 120 ? `${body.slice(0, 119).trimEnd()}…` : body, tip: HELPER_TIP[kind] };
}

/** 천리안 2A 위성 사진(서버가 키를 들고 대신 받아 옴). 없거나 실패하면 이유를 담아 throw. */
export async function fetchSatellite(signal?: AbortSignal): Promise<{ url: string; observedAt: string | null; channel: string | null }> {
  if (DEMO_ONLY) throw new Error("데모에서는 위성 사진을 받지 않아요.");
  const response = await fetch(`${API_URL}/space/satellite`, { signal, cache: "no-store" });
  if (!response.ok) {
    const detail = await response.json().then((d) => d.detail as string).catch(() => "");
    throw new Error(detail || `서버가 ${response.status} 로 답했어요.`);
  }
  return {
    url: URL.createObjectURL(await response.blob()),
    observedAt: response.headers.get("X-Observed-At"),
    channel: response.headers.get("X-Channel"),
  };
}

/** 오늘 앞뒤 3일의 하루 물 높이 차(국립해양조사원 예측 조위). */
export async function fetchTideWeek(signal?: AbortSignal): Promise<{ station: string; source: string; days: import("@/lib/moonweek").TideDay[] }> {
  if (DEMO_ONLY) throw new Error("데모에서는 일주일 물 높이를 받지 않아요.");
  const response = await fetch(`${API_URL}/sea/tide-week`, { signal, cache: "no-store" });
  if (!response.ok) throw new Error(`서버가 ${response.status} 로 답했어요.`);
  return response.json();
}
