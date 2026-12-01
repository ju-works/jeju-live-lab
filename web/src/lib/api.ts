// 서버(api)를 부르는 곳은 이 파일 하나뿐입니다. 화면 파일에서 fetch 를 직접 부르지 않습니다.
// (수업 자료와 같은 층: app → hooks → lib/api.ts → 서버)
import type { JejuNow } from "@/lib/now";

/** 서버 주소. 비밀 값이 아니라서 NEXT_PUBLIC_ 으로 둡니다. */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/$/, "");

export async function fetchNow(signal?: AbortSignal): Promise<JejuNow> {
  const response = await fetch(`${API_URL}/now`, { signal, cache: "no-store" });
  if (!response.ok) throw new Error(`서버가 ${response.status} 로 답했어요.`);
  return (await response.json()) as JejuNow;
}
