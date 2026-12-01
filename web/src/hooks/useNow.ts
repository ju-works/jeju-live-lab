"use client";

// 지금의 제주를 불러오고, 10분마다 새로 받습니다(서버도 10분 동안 같은 값을 줍니다).
import { useEffect, useState } from "react";
import { fetchNow } from "@/lib/api";
import type { JejuNow } from "@/lib/now";

const REFRESH_MS = 10 * 60 * 1000;

export type NowState =
  | { status: "loading" }
  | { status: "ready"; data: JejuNow }
  | { status: "error"; message: string };

export function useNow(): NowState {
  const [state, setState] = useState<NowState>({ status: "loading" });

  useEffect(() => {
    let alive = true;
    const controller = new AbortController();
    const load = async () => {
      try {
        const data = await fetchNow(controller.signal);
        if (alive) setState({ status: "ready", data });
      } catch (error) {
        // 이미 데이터가 있으면 그대로 두고(화면이 비지 않게), 처음 불러올 때만 오류를 보여 줍니다.
        if (alive) setState((prev) => (prev.status === "ready" ? prev : { status: "error", message: String(error) }));
      }
    };
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      alive = false;
      controller.abort();
      clearInterval(timer);
    };
  }, []);

  return state;
}
