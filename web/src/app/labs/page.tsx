"use client";

// 연구소 고르기 — 연구소마다 색깔 있는 큰 카드: 지금 값 · 내가 해 본 미션 수 · 미래 연결 한 줄.
import ArtCard from "@/components/ArtCard";
import CrewAvatar from "@/components/CrewAvatar";
import { CREW_OF_LAB } from "@/data/crew";
import { ChevronRight, FlaskConical } from "lucide-react";
import Link from "next/link";
import DemoBanner from "@/components/DemoBanner";
import { KidPage, KidTabs, PageHead } from "@/components/kid/KidUI";

import { useNow } from "@/hooks/useNow";
import { useProgress } from "@/hooks/useProgress";
import { LAB_ORDER, LABS, labMissions } from "@/lib/labs";
import { sunAltitudeAt } from "@/lib/sun";

export default function LabsPage() {
  const now = useNow();
  const data = now.status === "ready" ? now.data : null;
  const sun = data ? sunAltitudeAt(data.updated_at) : null;
  const p = useProgress();

  return (
    <KidPage>
      <PageHead icon={FlaskConical} crew="droplet" title="미래 연구소" sub="제주의 미래를 만드는 세 가지 성장엔진(에너지 · 우주 · 바이오)과 바다·한라산 과학. 어디부터 탐구할까요?" say="오늘은 어느 연구소의 연구원이 되어 볼까?" />
      <DemoBanner data={data} />
      <KidTabs
        label="연구소 고르기"
        tabs={LAB_ORDER.map((id) => {
          const lab = LABS[id];
          const first = lab.gauges(data, sun)[0];
          const ms = labMissions(id);
          const done = ms.filter((m) => p.mission[m.id]).length;
          return {
            id,
            emoji: lab.emoji,
            label: lab.title.replace(" 연구소", ""),
            panel: (
              <Link href={`/labs/${id}`} className="group grid h-full overflow-hidden rounded-[28px] bg-white shadow-[0_6px_0_rgba(232,98,26,0.08)] transition hover:-translate-y-1">
                <span className="relative block bg-[#fff8ee]">
                  <ArtCard slot={`banner-${id}`} fallback={ms[0]?.image} className="h-[clamp(115px,23dvh,200px)] w-full" />
                  <span className="absolute left-3 top-3 rounded-full px-3 py-1 text-sm font-bold text-white" style={{ background: lab.color }}>
                    {lab.title}
                  </span>
                </span>
                <span className="grid content-start gap-3 p-5">
                  <span className="flex items-center gap-2"><CrewAvatar id={CREW_OF_LAB[id]} size={42} /><b className="text-xl leading-snug">{lab.bigQuestion}</b></span>
                  <span className="text-sm font-light leading-relaxed text-muted">{lab.tagline}</span>
                  <span className="flex flex-wrap items-center gap-1 text-xs font-medium text-muted" aria-label="탐구 순서">
                    {["예측", "관찰", "놀람", "이름 붙이기"].map((s, i) => (
                      <span key={s} className="flex items-center gap-1">
                        {i > 0 && <span aria-hidden="true">›</span>}
                        <span className="rounded-full bg-[#f7f2ea] px-2 py-0.5">{s}</span>
                      </span>
                    ))}
                  </span>
                  <span className="mt-auto flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-lg px-2 py-0.5 text-sm" style={{ background: `${lab.color}1a`, color: lab.color }}>
                      오늘 {first.label} <b>{now.status === "loading" ? "…" : first.value}</b>
                    </span>
                    <span className="text-xs text-muted">
                      도전 {done}/{ms.length}
                    </span>
                  </span>
                  <span className="flex w-fit items-center gap-1 rounded-full px-4 py-2 text-sm font-bold text-white" style={{ background: lab.color }}>
                    탐구하러 가기 <ChevronRight size={16} aria-hidden="true" className="transition group-hover:translate-x-0.5" />
                  </span>
                </span>
              </Link>
            ),
          };
        })}
      />
    </KidPage>
  );
}
