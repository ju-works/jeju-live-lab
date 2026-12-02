"use client";

// 이 기기에 저장된 "내가 한 것" 도장. 다른 화면(또는 다른 탭)에서 찍어도 바로 반영돼요.
import { useEffect, useState } from "react";
import { emptyProgress, loadProgress, PROGRESS_KEY, type Progress } from "@/lib/progress";

export function useProgress(): Progress {
  const [p, setP] = useState<Progress>(emptyProgress);
  useEffect(() => {
    const load = () => setP(loadProgress());
    // 저장소(localStorage)는 브라우저에만 있어서 화면이 뜬 뒤에 읽어요.
    load();
    const onStorage = (e: StorageEvent) => e.key === PROGRESS_KEY && load();
    window.addEventListener("jejulivelab-progress", load);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("jejulivelab-progress", load);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  return p;
}
