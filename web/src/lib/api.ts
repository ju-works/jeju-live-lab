// 서버(api)를 부르는 곳은 이 파일 하나뿐입니다. 화면 파일에서 fetch 를 직접 부르지 않습니다.
// (수업 자료와 같은 층: app → hooks → lib/api.ts → 서버)
import type { JejuNow } from "@/lib/now";
import type { Tle } from "@/lib/passes";

/** 서버 주소. 비밀 값이 아니라서 NEXT_PUBLIC_ 으로 둡니다. */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/$/, "");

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
