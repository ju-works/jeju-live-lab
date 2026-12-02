"use client";

// 수업 단계를 오늘 데이터로 만들어 큰 화면에 띄웁니다. 데이터가 오면 단계도 다시 만들어요.
import { useState } from "react";
import LessonPlayer from "@/components/LessonPlayer";
import { CHAPTERS } from "@/data/jeju";
import { MISSIONS } from "@/data/missions";
import { useNow } from "@/hooks/useNow";
import { AGES, type AgeKey } from "@/lib/eyeLevel";
import { chapterLesson, missionLesson } from "@/lib/lesson";
import { sunAltitudeAt } from "@/lib/sun";

export default function LessonView({ kind, id }: { kind: "mission" | "jeju"; id: string }) {
  const now = useNow();
  const data = now.status === "ready" ? now.data : null;
  const sun = data ? sunAltitudeAt(data.updated_at) : null;
  const [age, setAge] = useState<AgeKey>("g34");

  if (kind === "mission") {
    const m = MISSIONS.find((x) => x.id === id)!;
    return <LessonPlayer title={m.title} steps={missionLesson(m, data, sun)} backHref="/teacher" demo={Boolean(data?.demo)} />;
  }
  const c = CHAPTERS.find((x) => x.id === id)!;
  return (
    <LessonPlayer
      key={age}
      title={`제${c.no}장 ${c.title}`}
      steps={chapterLesson(c, data, sun, age)}
      backHref={`/jeju/${c.id}`}
      demo={Boolean(data?.demo)}
      extra={
        <label className="flex items-center gap-1 text-sm">
          <span className="opacity-70">이야기</span>
          <select value={age} onChange={(e) => setAge(e.target.value as AgeKey)} className="rounded-pill bg-white/10 px-2 py-1 text-white">
            {AGES.map((a) => (
              <option key={a.key} value={a.key} className="text-ink">
                {a.label}
              </option>
            ))}
          </select>
        </label>
      }
    />
  );
}
