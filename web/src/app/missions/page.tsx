"use client";

// 탐구 미션 카드 목록(샘플 20개). 연구소 · 나이로 골라 보고, 카드마다 "오늘의 정답"을 실제 데이터로 보여 줍니다.
import Link from "next/link";
import { useMemo, useState } from "react";
import SunCalc from "suncalc";
import { MISSIONS, type Age, type Lab } from "@/data/missions";
import { useNow } from "@/hooks/useNow";
import { liveAnswer } from "@/lib/missions";
import { JEJU } from "@/lib/scene";

const LABS: { id: Lab | "all"; label: string }[] = [
  { id: "all", label: "전체" },
  { id: "energy", label: "⚡ 에너지" },
  { id: "space", label: "🛰️ 우주" },
  { id: "earth", label: "🌊 바다·한라산" },
  { id: "bio", label: "🌱 바이오" },
];
const AGES: (Age | "all")[] = ["all", "유치원", "1~2학년", "3~4학년", "5학년"];
const LAB_COLOR: Record<Lab, string> = {
  energy: "var(--color-energy)",
  space: "var(--color-space)",
  earth: "var(--color-sea)",
  bio: "var(--color-land)",
};

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`rounded-pill border px-3 py-1.5 text-sm ${on ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink"}`}
    >
      {children}
    </button>
  );
}

export default function MissionsPage() {
  const now = useNow();
  const data = now.status === "ready" ? now.data : null;
  const [lab, setLab] = useState<Lab | "all">("all");
  const [age, setAge] = useState<Age | "all">("all");
  // 해 높이(도): 지금 시각으로 계산합니다(자외선 자료를 신청하기 전 대신 쓰는 값).
  const [sunAltitude] = useState(() => (SunCalc.getPosition(new Date(), JEJU.lat, JEJU.lng).altitude * 180) / Math.PI);

  const shown = useMemo(
    () => MISSIONS.filter((m) => (lab === "all" || m.lab === lab) && (age === "all" || m.ages.includes(age))),
    [lab, age],
  );

  return (
    <main className="mx-auto grid max-w-6xl gap-4 px-4 py-5">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <Link href="/" className="text-sm text-muted underline-offset-2 hover:underline">
            ← 지금, 제주는
          </Link>
          <h1 className="text-2xl font-bold">탐구 미션</h1>
          <p className="text-sm text-muted">예측하고, 실제 제주 데이터로 확인해요. 정답은 그날그날 바뀌어요.</p>
        </div>
        <p className="rounded-pill border border-line bg-surface px-3 py-1 text-xs text-muted">샘플 미션 20개 · 버전 0</p>
      </header>

      <div className="grid gap-2">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="연구소 고르기">
          {LABS.map((item) => (
            <Chip key={item.id} on={lab === item.id} onClick={() => setLab(item.id)}>
              {item.label}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="나이 고르기">
          {AGES.map((item) => (
            <Chip key={item} on={age === item} onClick={() => setAge(item)}>
              {item === "all" ? "모든 나이" : item}
            </Chip>
          ))}
        </div>
      </div>

      <p className="text-sm text-muted" aria-live="polite">
        {shown.length}개의 미션
      </p>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((mission) => {
          const answer = liveAnswer(mission.answerFrom, data, sunAltitude);
          return (
            <li key={mission.id} className="grid overflow-hidden rounded-card border border-line bg-surface" style={{ borderTop: `4px solid ${LAB_COLOR[mission.lab]}` }}>
              <img src={mission.image} alt="" width={320} height={200} className="aspect-[8/5] w-full object-cover" />
              <div className="grid gap-2 p-4">
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
                  <span className="rounded-pill border border-line px-2 py-0.5">{mission.kind}</span>
                  <span>{mission.ages.join(" · ")}</span>
                  <span>· {mission.minutes}분</span>
                </div>
                <h2 className="text-lg font-bold">{mission.title}</h2>
                <p>🤔 {mission.question}</p>
                <p className="text-sm text-muted">✅ {mission.howToCheck}</p>
                <div className="rounded-xl bg-mist p-3 text-sm">
                  <p className="font-mono text-[11px] tracking-wider text-muted">오늘의 정답 · 실제 데이터</p>
                  <p className="font-bold">
                    {now.status === "loading" ? "불러오는 중이에요..." : (answer ?? (mission.answerFrom === "none" ? "직접 관찰해서 적어요" : "지금은 확인할 수 없어요"))}
                  </p>
                </div>
                <p className="text-sm">
                  <span className="text-muted">이론 이름</span> {mission.theory}
                </p>
                <p className="text-sm">
                  💡 {mission.futureLink} <span className="text-muted">— {mission.career}</span>
                </p>
              </div>
            </li>
          );
        })}
      </ul>

      <footer className="grid gap-1 border-t border-line pt-3 text-xs text-muted">
        <p>미션 내용은 샘플이에요. 정답은 기상청 · 국립해양조사원 · 한국천문연구원 · Where the ISS at 의 실제 값으로 계산해요.</p>
        <p>그림: 이 프로젝트에서 직접 그린 그림(CC0, 누구나 자유롭게 사용 가능).</p>
      </footer>
    </main>
  );
}
