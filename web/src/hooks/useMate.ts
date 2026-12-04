"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_MATE, loadMate, MATE_CHANGE } from "@/data/crew";

function subscribe(listener: () => void) {
  window.addEventListener(MATE_CHANGE, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(MATE_CHANGE, listener);
    window.removeEventListener("storage", listener);
  };
}

export function useMate() {
  return useSyncExternalStore(subscribe, loadMate, () => DEFAULT_MATE);
}
