"use client";

// 미션 상세: 학습 단계(예측 → 확인 → 이름 붙이기 → 미래 연결)를 한 장의 큰 카드로. 옆에는 같은 연구소의 다음 미션.
import { crewOfMission } from "@/data/crew";
import { MonitorPlay, Target } from "lucide-react";
import Link from "next/link";
import DemoBanner from "@/components/DemoBanner";
import { InlineIcon, KidCard, KidPage, KidTabs, PageHead, Stamp, WhereBar } from "@/components/kid/KidUI";
import { LAB_ICON } from "@/lib/icons";
import MissionCard from "@/components/MissionCard";
import { MISSIONS } from "@/data/missions";
import { useNow } from "@/hooks/useNow";
import { useProgress } from "@/hooks/useProgress";
import { LABS } from "@/lib/labs";
import { liveAnswer } from "@/lib/missions";
import { sunAltitudeAt } from "@/lib/sun";

const STEPS = ["예측", "관찰", "놀람", "이름 붙이기"];

export default function MissionView({ id }: { id: string }) {
  const m = MISSIONS.find((x) => x.id === id)!;
  const now = useNow();
  const data = now.status === "ready" ? now.data : null;
  const sun = data ? (sunAltitudeAt(data.updated_at) ?? undefined) : undefined;
  const p = useProgress();
  const same = MISSIONS.filter((x) => x.lab === m.lab && x.id !== m.id);
  const lab = LABS[m.lab];

  return (
    <KidPage>
      <WhereBar trail={[{ label: "오늘의 도전", href: "/missions" }, { label: lab.title, icon: LAB_ICON[m.lab] }, { label: m.title }]} />
      <PageHead icon={Target} crew={crewOfMission(m.id)} title={m.title} say="먼저 내 생각을 골라 봐. 그다음에 오늘 제주가 정답을 알려 줄게!" mood="think" right={<Stamp done={!!p.mission[m.id]} />} />
      <DemoBanner data={data} />
      <KidTabs
        label="도전 칸"
        tabs={[
          {
            id: "do",
            emoji: "🎯",
            label: "도전",
            panel: (
              <ul className="grid">
                <MissionCard key={m.id} mission={m} answer={liveAnswer(m.answerFrom, data, sun)} loading={now.status === "loading"} compact />
              </ul>
            ),
          },
          {
            id: "more",
            emoji: "🧭",
            label: "더 보기",
            panel: (
              <>
                <ol className="flex flex-wrap items-center gap-1.5 text-sm" aria-label="탐구 순서">
                  {STEPS.map((s, i) => (
                    <li key={s} className="flex items-center gap-1.5">
                      <span className="rounded-full bg-white px-3 py-1 font-bold shadow-sm">
                        {i + 1}. {s}
                      </span>
                      {i < STEPS.length - 1 && <span aria-hidden="true">→</span>}
                    </li>
                  ))}
                </ol>
                <Link href={`/lesson/mission/${m.id}`} className="rounded-[28px] bg-[#2f3a8f] p-4 font-bold text-white shadow-lg">
                  <InlineIcon icon={MonitorPlay} color="currentColor" />큰 화면으로 함께 하기 →
                </Link>
              {same.length > 0 && (
                <KidCard className="grid gap-2">
                  <h2 className="text-sm font-bold">
                    {lab.title}의 다른 도전
                  </h2>
                  <ul className="grid gap-1.5">
                    {same.slice(0, 5).map((x) => (
                      <li key={x.id}>
                        <Link href={`/missions/${x.id}`} className="flex items-center justify-between gap-2 rounded-2xl bg-[#f7f9fa] px-3 py-2 text-sm hover:bg-[#fff1e4]">
                          <span className="truncate">{x.title}</span>
                          <Stamp done={!!p.mission[x.id]} small />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </KidCard>
              )}

              </>
            ),
          },
        ]}
      />
    </KidPage>
  );
}
