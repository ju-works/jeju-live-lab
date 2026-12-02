"use client";

// 선생님 화면 오른쪽 "우리 반 오늘": 이 기기에서 만든 첫 학급의 오늘 낸 일기 수와 하늘 고른 수.
// 선생님 열쇠는 이 기기에만 있고(학급 코드 화면에서 만든 것), 아이 이름은 받지 않아요.
import { School } from "lucide-react";
import { InlineIcon } from "@/components/kid/KidUI";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DEMO_ONLY, fetchClassDiary, type ClassDiary } from "@/lib/api";
import { loadTeacherClasses, prettyCode, skyTally, type TeacherClass } from "@/lib/classroom";
import { kstDate } from "@/lib/progress";

export default function TeacherToday() {
  const [cls, setCls] = useState<TeacherClass | null>(null);
  const [diary, setDiary] = useState<ClassDiary | null>(null);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const today = kstDate(new Date());

  useEffect(() => {
    const first = loadTeacherClasses()[0] ?? null;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCls(first);
    setReady(true);
    if (!first || DEMO_ONLY) return;
    let alive = true;
    fetchClassDiary(first.code, first.key)
      .then((d) => alive && setDiary(d))
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : "반 일기를 받지 못했어요"));
    return () => {
      alive = false;
    };
  }, []);

  const todays = diary?.entries.filter((e) => e.date === today) ?? [];
  const tally = diary ? skyTally(diary.entries, today) : [];

  return (
    <section className="grid content-start gap-3 rounded-[28px] bg-[#2f3a8f] p-4 text-white shadow-lg" aria-labelledby="class-today">
      <h2 id="class-today" className="font-bold">
        <InlineIcon icon={School} />우리 반 오늘
      </h2>
      {!ready ? null : DEMO_ONLY ? (
        <p className="text-sm opacity-90">데모 모드에서는 학급 코드를 쓸 수 없어요.</p>
      ) : !cls ? (
        <>
          <p className="text-sm opacity-90">아직 이 기기에서 만든 학급 코드가 없어요. 코드를 만들면 아이들이 낸 데이터 일기가 여기에 모여요.</p>
          <Link href="/teacher/class" className="w-fit rounded-full bg-white px-4 py-1.5 text-sm font-bold text-[#2f3a8f]">
            학급 코드 만들기 →
          </Link>
        </>
      ) : (
        <>
          <p className="text-sm opacity-90">
            {cls.name} · 코드 <b className="font-mono">{prettyCode(cls.code)}</b>
          </p>
          {error ? (
            <p className="text-sm">{error}</p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <p className="grid rounded-2xl bg-white/15 p-3">
                <span className="text-xs opacity-80">오늘 낸 일기</span>
                <b className="text-2xl">{diary ? `${todays.length}편` : "…"}</b>
              </p>
              <p className="grid rounded-2xl bg-white/15 p-3">
                <span className="text-xs opacity-80">모두 모인 일기</span>
                <b className="text-2xl">{diary ? `${diary.entries.length}편` : "…"}</b>
              </p>
            </div>
          )}
          {tally.length > 0 && (
            <p className="text-sm">
              오늘 하늘: {tally.map((t) => `${t.emoji} ${t.n}`).join(" · ")}
            </p>
          )}
          <Link href="/teacher/class" className="w-fit rounded-full bg-white px-4 py-1.5 text-sm font-bold text-[#2f3a8f]">
            반 일기 표 · 큰 화면 코드 →
          </Link>
        </>
      )}
    </section>
  );
}
