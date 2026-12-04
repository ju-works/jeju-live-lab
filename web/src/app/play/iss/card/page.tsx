"use client";

// 인쇄용 "가족과 함께 창밖 보기" 카드 (/play/iss/card). 다음에 맨눈으로 볼 수 있는 우주 집 통과 하나를 크게 보여 줘요.
import Link from "next/link";
import { useMemo, useState } from "react";
import IssTonightCard from "@/components/IssTonightCard";
import CrewAvatar from "@/components/CrewAvatar";
import { useTle } from "@/hooks/useTle";
import { findPasses } from "@/lib/passes";

export default function IssFamilyCardPage() {
  const tleState = useTle();
  const tle = tleState.status === "ready" ? tleState.tle : null;
  const demo = tleState.status === "ready" && tleState.demo;
  // 데모 궤도 자료는 2026-12-01 것이라, 데모일 때는 그날 10시를 '지금'으로 계산해요(우주 집 잡기 화면과 같음).
  const [real] = useState(() => new Date());
  const clock = demo ? new Date("2026-12-01T10:00:00+09:00") : real;
  const pass = useMemo(
    () => (tle ? (findPasses(tle, clock, 48).find((p) => p.visible && p.end.getTime() > clock.getTime()) ?? null) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tle, demo],
  );

  return (
    <main className="mx-auto grid max-w-xl gap-4 px-4 py-5 print:max-w-none print:p-0">
      <div className="flex items-center justify-between gap-2 print:hidden">
        <Link href="/play/iss" className="text-sm underline">
          ← 우주 집 잡기
        </Link>
        <button type="button" onClick={() => window.print()} disabled={!pass} className="rounded-pill bg-ink px-4 py-2 font-bold text-white disabled:opacity-40">
          인쇄하기
        </button>
      </div>
      <header className="flex items-center gap-3">
        <CrewAvatar id="cosmos" size={72} fullBody />
        <div>
          <h1 className="text-2xl font-bold">오늘 밤, 우주 집을 찾아요!</h1>
          <p className="text-sm text-muted">사람이 사는 우주 집(국제우주정거장)이 우리 동네 하늘을 지나가요.</p>
        </div>
      </header>
      {tleState.status === "loading" && <p className="text-sm text-muted">궤도 자료를 불러오는 중이에요...</p>}
      {tleState.status === "error" && <p className="text-sm text-muted">궤도 자료를 받지 못했어요.</p>}
      {tle && <IssTonightCard pass={pass} clock={clock} family />}
      <p className="text-xs text-muted">
        제주시에서 본 계산이에요. 궤도 자료: {tle?.source ?? "Where the ISS at"} · 계산: satellite.js(SGP4){demo ? " · 데모(2026-12-01 자료)" : ""}. 몇 분 어긋날 수 있고 구름은 계산하지 않아요.
      </p>
    </main>
  );
}
