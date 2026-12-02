"use client";

// 지금의 제주를 불러오고, 10분마다 새로 받습니다(서버도 10분 동안 같은 값을 줍니다).
import { useEffect, useState } from "react";
import { DEMO_ONLY, fetchDemo, fetchNow } from "@/lib/api";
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
        const data = DEMO_ONLY ? await fetchDemo(controller.signal) : await fetchNow(controller.signal);
        if (alive) setState({ status: "ready", data });
      } catch (error) {
        if (!alive) return;
        // 이미 진짜 데이터가 있으면 그대로 둡니다(화면이 비지 않게).
        // 처음부터 서버에 닿지 못하면 데모 데이터(실제 과거 응답)로 보여 주고, 화면에 "데모"라고 크게 표시합니다.
        try {
          const demo = await fetchDemo(controller.signal);
          if (alive) setState((prev) => (prev.status === "ready" && !prev.data.demo ? prev : { status: "ready", data: demo }));
        } catch {
          if (alive) setState((prev) => (prev.status === "ready" ? prev : { status: "error", message: String(error) }));
        }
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
