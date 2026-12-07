"use client";

// 탐구 미션 — "오늘의 미션 + 학년별 화면" 구성.
// 맨 위 오늘의 미션 하나를 크게. 유아 · 저학년을 고르면 큰 그림 카드만, 고학년(또는 모두)은 시간 · 단계가 보이는 목록.
// 예측 · 정답 확인은 미션 상세(/missions/[id])에서 해요.
import TopicCardCatalog from "@/components/TopicCardCatalog";
import { crewOfMission } from "@/data/crew";
import { Target } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import DemoBanner from "@/components/DemoBanner";
import { KidCard, KidPage, KidTabs, PageHead, Pill, Stamp } from "@/components/kid/KidUI";
import CrewBubble from "@/components/CrewBubble";
import { LAB_COLOR } from "@/components/MissionCard";
import { MISSIONS, type Lab } from "@/data/missions";
import { BAND_LABEL, BANDS, bandOf, contentBandForSelection, bandText, type Band } from "@/lib/ageBand";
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

const CHALLENGE_CATALOG = [
  { slot: "catalog-challenge-energy", title: "에너지 예측", description: "오늘 바람과 햇빛을 보고 결과를 먼저 예상해요.", ratio: "card" },
  { slot: "catalog-challenge-space", title: "우주 관찰", description: "ISS와 달의 움직임을 제주 하늘에서 찾아봐요.", ratio: "card" },
  { slot: "catalog-challenge-earth", title: "바다·한라산 비교", description: "밀물·썰물과 높이에 따른 환경 값을 비교해요.", ratio: "card" },
  { slot: "catalog-challenge-bio", title: "바이오 한 걸음", description: "식물과 자외선을 부담 없이 관찰하고 기록해요.", ratio: "card" },
] as const;

export default function MissionsPage() {
  const now = useNow();
  const data = now.status === "ready" ? now.data : null;
  const p = useProgress();
  const [age, setAge] = useState<Band | "all">("all");
  const today = missionOfDay(data ? new Date(data.updated_at) : new Date());
  const young = age === "k" || age === "all" || age === "g12";


  return (
    <KidPage>
      <PageHead icon={Target} crew={crewOfMission(today.id)} title="오늘의 도전" sub="예측하고 실제 제주 값으로 확인해요." say="예측이 맞았는지는 오늘 제주가 알려 줘!" mood="think" />
      <DemoBanner data={data} />

      <KidTabs
        label="도전 고르기"
        tabs={[
          {
            id: "today",
            emoji: "🎯",
            label: "오늘",
            panel: (
              <>
                <CrewBubble id={crewOfMission(today.id)} size={56} face />
                <Link href={`/missions/${today.id}`} className="grid overflow-hidden rounded-[28px] bg-[#ff8a3d] text-white shadow-[0_12px_40px_rgba(255,138,61,0.3)] transition hover:-translate-y-0.5 sm:grid-cols-[minmax(0,1fr)_320px]">
                  <div className="grid content-center gap-1.5 p-4 sm:gap-2 sm:p-5">
                    <span className="flex items-center gap-2">
                      <span className="w-fit rounded-full bg-white/25 px-2.5 py-0.5 text-xs font-bold">오늘의 도전</span>
                      <Stamp done={!!p.mission[today.id]} small />
                    </span>
                    <b className="text-xl sm:text-2xl">{today.title}</b>
                    <span className="text-sm leading-snug sm:text-base">🤔 {today.question}</span>
                    <span className="text-sm opacity-90">
                      {today.kind} · {bandText(today.ages)} · {today.minutes}분
                    </span>
                    <span className="mt-1 w-fit rounded-full bg-[#5a2a10] px-4 py-1.5 text-sm font-bold">도전 시작 →</span>
                  </div>
                  <img src={today.image} alt="" className="aspect-[8/5] w-full object-contain sm:aspect-auto sm:h-full sm:min-h-28" />
                </Link>


                <p className="px-1 text-sm text-muted">
                  {MISSIONS.length}개 중 <b className="text-ink">{stampCount(p, "mission")}개</b> 해 봤어요
                </p>
              </>
            ),
          },
          {
            id: "topics",
            emoji: "🗂️",
            label: "주제별",
            panel: (
              <KidTabs
                label="도전 주제"
                tabs={LAB_PILLS.filter((l) => l.id !== "all").map((l) => {
            const list = MISSIONS.filter((m) => m.lab === l.id);
            const done = list.filter((m) => p.mission[m.id]).length;
            const shown = list.filter((m) => age === "all" || m.ages.some((a) => bandOf(a) === contentBandForSelection(age)));
            return {
              id: l.id,
              emoji: LABS[l.id as Lab].emoji,
              label: l.id === "earth" ? "바다·산" : l.label,
              panel: (
                <KidCard className="grid gap-2 !p-3 sm:gap-3 sm:!p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="text-lg font-extrabold" style={{ color: LAB_COLOR[l.id as Lab] }}>
                      {l.label} 도전
                    </h2>
                    <p className="text-sm text-muted">
                      {list.length}개 중 <b className="text-ink">{done}개</b> 해 봤어요
                    </p>
                  </div>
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
                  <ul className="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-3">
                    {shown.map((m) => (
                      <li key={m.id}>
                        <Link href={`/missions/${m.id}`} className="rise-in relative grid h-full content-start overflow-hidden rounded-3xl bg-[#fff8e6] transition hover:-translate-y-0.5">
                          <img src={m.image} alt="" width={320} height={200} className="aspect-[8/5] w-full object-contain" />
                          <span className="absolute right-2 top-2">
                            <Stamp done={!!p.mission[m.id]} />
                          </span>
                          <span className="grid gap-0.5 p-3">
                            <b className={`${young ? "text-sm sm:text-base" : "text-sm"} line-clamp-2 leading-snug`}>{m.title}</b>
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
                </KidCard>
              ),
            };
                  })}
              />
            ),
          },
        ]}
      />

      <TopicCardCatalog title="오늘의 도전 그림카드" items={CHALLENGE_CATALOG} />

      <footer className="grid gap-1 px-2 text-xs text-muted">
        <p>미션 내용은 샘플이에요. 정답은 기상청 · 국립해양조사원 · 한국천문연구원 · Where the ISS at 의 실제 값으로 계산해요.</p>
        <p>그림: 이 프로젝트에서 직접 그린 그림(CC0, 누구나 자유롭게 사용 가능).</p>
      </footer>
    </KidPage>
  );
}
