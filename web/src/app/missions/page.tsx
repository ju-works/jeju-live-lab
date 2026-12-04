"use client";

// 탐구 미션 — "오늘의 미션 + 학년별 화면" 구성.
// 맨 위 오늘의 미션 하나를 크게. 유아 · 저학년을 고르면 큰 그림 카드만, 고학년(또는 모두)은 시간 · 단계가 보이는 목록.
// 예측 · 정답 확인은 미션 상세(/missions/[id])에서 해요.
import { Target } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import DemoBanner from "@/components/DemoBanner";
import { KidCard, KidPage, PageHead, Pill, Stamp } from "@/components/kid/KidUI";
import CrewBubble from "@/components/CrewBubble";
import { LAB_COLOR } from "@/components/MissionCard";
import { MISSIONS, type Lab } from "@/data/missions";
import { BAND_LABEL, BANDS, bandOf, bandText, type Band } from "@/lib/ageBand";
import { useNow } from "@/hooks/useNow";
import { useProgress } from "@/hooks/useProgress";
import { LABS } from "@/lib/labs";
import { missionOfDay, stampCount } from "@/lib/progress";

const LAB_PILLS: { id: Lab | "all"; label: string }[] = [
  { id: "all", label: "전체" },
  { id: "energy", label: "에너지" },
  { id: "space", label: "우주" },
  { id: "earth", label: "바다·한라산" },
  { id: "bio", label: "바이오" },
];
const AGES: (Band | "all")[] = ["all", ...BANDS.map((b) => b.id)];

export default function MissionsPage() {
  const now = useNow();
  const data = now.status === "ready" ? now.data : null;
  const p = useProgress();
  const [lab, setLab] = useState<Lab | null>(null); // null = 주제 고르기 화면
  const [age, setAge] = useState<Band | "all">("all");
  const today = missionOfDay(data ? new Date(data.updated_at) : new Date());
  const young = age === "kid" || age === "low";

  const shown = useMemo(() => MISSIONS.filter((m) => (!lab || m.lab === lab) && (age === "all" || m.ages.some((a) => bandOf(a) === age))), [lab, age]);

  return (
    <KidPage>
      <PageHead icon={Target} title="오늘의 도전" sub="먼저 예측하고, 실제 제주 데이터로 확인해요. 정답은 그날그날 바뀌어요." say="예측이 맞았는지는 오늘 제주가 알려 줘!" mood="think" />
      <DemoBanner data={data} />
      <CrewBubble id="cosmos" size={80} />

      {/* 오늘의 미션 */}
      <Link href={`/missions/${today.id}`} className="grid overflow-hidden rounded-[28px] bg-[#ff8a3d] text-white shadow-[0_12px_40px_rgba(255,138,61,0.3)] transition hover:-translate-y-0.5 sm:grid-cols-[minmax(0,1fr)_260px]">
        <div className="grid content-center gap-2 p-5">
          <span className="flex items-center gap-2">
            <span className="w-fit rounded-full bg-white/25 px-2.5 py-0.5 text-xs font-bold">오늘의 도전</span>
            <Stamp done={!!p.mission[today.id]} small />
          </span>
          <b className="text-2xl">{today.title}</b>
          <span>🤔 {today.question}</span>
          <span className="text-sm opacity-90">
            {today.kind} · {bandText(today.ages)} · {today.minutes}분
          </span>
          <span className="mt-1 w-fit rounded-full bg-[#5a2a10] px-4 py-1.5 text-sm font-bold">도전 시작 →</span>
        </div>
        <img src={today.image} alt="" width={320} height={200} className="hidden h-full w-full object-cover sm:block" />
      </Link>

      <KidCard className="grid gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          {lab ? (
            <button type="button" onClick={() => setLab(null)} className="squishy text-lg font-extrabold">
              ← {LAB_PILLS.find((l) => l.id === lab)?.label} 도전
            </button>
          ) : (
            <h2 className="text-lg font-extrabold">주제를 골라 봐!</h2>
          )}
          <p className="text-sm text-muted">
            {MISSIONS.length}개 중 <b className="text-ink">{stampCount(p, "mission")}개</b> 해 봤어요
          </p>
        </div>

        {!lab ? (
          // 1단계: 주제 카드(그림 크게) — 누르면 그 주제 도전만
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {LAB_PILLS.filter((l) => l.id !== "all").map((l) => {
              const list = MISSIONS.filter((m) => m.lab === l.id);
              const done = list.filter((m) => p.mission[m.id]).length;
              return (
                <li key={l.id}>
                  <button type="button" onClick={() => setLab(l.id as Lab)} className="rise-in grid w-full overflow-hidden rounded-3xl bg-white text-left shadow-[0_8px_24px_rgba(28,35,39,0.08)] transition hover:-translate-y-1" style={{ borderBottom: `6px solid ${LAB_COLOR[l.id as Lab]}` }}>
                    <img src={list[0]?.image} alt="" width={320} height={200} className="aspect-[8/5] w-full object-cover" />
                    <span className="grid gap-0.5 p-3">
                      <b className="text-lg" style={{ color: LAB_COLOR[l.id as Lab] }}>
                        {LABS[l.id as Lab].emoji} {l.label}
                      </b>
                      <span className="text-sm text-muted">
                        도전 {list.length}개 · 해 본 것 {done}개
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <>
            <div className="no-scrollbar flex gap-2 overflow-x-auto" role="group" aria-label="연령 고르기">
              {AGES.map((a) => (
                <Pill key={a} on={age === a} onClick={() => setAge(a)}>
                  {a === "all" ? "모든 연령" : BAND_LABEL[a]}
                </Pill>
              ))}
            </div>
            <p className="text-sm text-muted" aria-live="polite">
              {shown.length}개의 도전
            </p>
            {/* 2단계: 그 주제 도전 — 모든 연령에서 그림 카드 */}
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {shown.map((m) => (
                <li key={m.id}>
                  <Link href={`/missions/${m.id}`} className="rise-in relative grid overflow-hidden rounded-3xl bg-[#fff8e6] transition hover:-translate-y-0.5">
                    <img src={m.image} alt="" width={320} height={200} className="aspect-[8/5] w-full object-cover" />
                    <span className="absolute right-2 top-2">
                      <Stamp done={!!p.mission[m.id]} />
                    </span>
                    <span className="grid gap-0.5 p-3">
                      <b className={young ? "text-lg" : ""}>{m.title}</b>
                      {!young && (
                        <span className="text-xs text-muted">
                          {m.kind} · {bandText(m.ages)} · {m.minutes}분
                        </span>
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </KidCard>

      <footer className="grid gap-1 px-2 text-xs text-muted">
        <p>미션 내용은 샘플이에요. 정답은 기상청 · 국립해양조사원 · 한국천문연구원 · Where the ISS at 의 실제 값으로 계산해요.</p>
        <p>그림: 이 프로젝트에서 직접 그린 그림(CC0, 누구나 자유롭게 사용 가능).</p>
      </footer>
    </KidPage>
  );
}
