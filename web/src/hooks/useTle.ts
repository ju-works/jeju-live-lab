"use client";

// 우주정거장 궤도 요소를 한 번 받아 옵니다. 서버에 닿지 못하면 데모 궤도 요소(실제 과거 값)를 씁니다.
import { useEffect, useState } from "react";
import { DEMO_ONLY, fetchDemoTle, fetchTle } from "@/lib/api";
import type { Tle } from "@/lib/passes";

export type TleState = { status: "loading" } | { status: "ready"; tle: Tle; demo: boolean } | { status: "error" };

export function useTle(): TleState {
  const [state, setState] = useState<TleState>({ status: "loading" });
  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        if (DEMO_ONLY) throw new Error("demo");
        setState({ status: "ready", tle: await fetchTle(controller.signal), demo: false });
      } catch {
        try {
          setState({ status: "ready", tle: await fetchDemoTle(controller.signal), demo: true });
        } catch {
          if (!controller.signal.aborted) setState({ status: "error" });
        }
      }
    })();
    return () => controller.abort();
  }, []);
  return state;
}
