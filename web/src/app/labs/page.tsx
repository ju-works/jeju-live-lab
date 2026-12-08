"use client";

// 연구소 고르기 — 연구소마다 색깔 있는 큰 카드: 지금 값 · 내가 해 본 미션 수 · 미래 연결 한 줄.
import ArtCard from "@/components/ArtCard";
import { ChevronRight, FlaskConical } from "lucide-react";
import Link from "next/link";
import DemoBanner from "@/components/DemoBanner";
import { KidPage, KidTabs, PageHead, WhereBar, AgeSwitch } from "@/components/kid/KidUI";
import TopicCardCatalog from "@/components/TopicCardCatalog";

import { useNow } from "@/hooks/useNow";
import { useProgress } from "@/hooks/useProgress";
import { LAB_ORDER, LABS, labMissions } from "@/lib/labs";
import { sunAltitudeAt } from "@/lib/sun";

const CATALOG = {
  energy: [{ slot: "catalog-energy-wind", title: "오늘 바람과 풍차", description: "실시간 바람 세기와 풍력 발전을 이어 살펴봐요.", ratio: "card" as const }, { slot: "catalog-energy-sun", title: "햇빛과 에너지", description: "해의 높이와 일사량을 보며 에너지 흐름을 관찰해요.", ratio: "card" as const }],
  space: [{ slot: "catalog-space-iss", title: "오늘 ISS를 볼 수 있을까?", description: "실시간 궤도와 하늘 상태를 함께 확인해요.", ratio: "card" as const }, { slot: "catalog-space-moon", title: "달 관찰 시간", description: "달 모양과 뜨고 지는 시간을 차분히 살펴봐요.", ratio: "card" as const }],
  earth: [{ slot: "catalog-earth-tide", title: "밀물·썰물", description: "오늘 물 높이와 흐름을 바닷가 관찰로 이어가요.", ratio: "card" as const }, { slot: "catalog-earth-temp", title: "바다와 한라산 기온", description: "높이에 따른 실제 기온 차이를 비교해요.", ratio: "card" as const }],
  bio: [{ slot: "catalog-bio-uv", title: "자외선과 식물", description: "오늘 자외선과 식물의 가벼운 관찰 팁을 연결해요.", ratio: "card" as const }, { slot: "catalog-bio-care", title: "저부담 바이오 활동", description: "가르치지 않고 스며들게, 주변 식물을 살펴봐요.", ratio: "card" as const }],
} as const;
const BANNER_SLOTS = { energy: "banner-research-energy", space: "banner-research-space", earth: "banner-research-earth", bio: "banner-research-bio" } as const;

export default function LabsPage() {
  const now = useNow();
  const data = now.status === "ready" ? now.data : null;
  const sun = data ? sunAltitudeAt(data.updated_at) : null;
  const p = useProgress();

  return (
    <KidPage>
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden"><WhereBar trail={[]} back="/" /><AgeSwitch /></div>
      <PageHead icon={FlaskConical} crew={null} theme="labs" title="미래 연구소" sub="제주의 미래를 만드는 세 가지 성장엔진(에너지 · 우주 · 바이오)과 바다·한라산 과학. 어디부터 탐구할까요?" say="오늘은 어느 연구소의 연구원이 되어 볼까?" />
      <DemoBanner data={data} />
      <KidTabs
        label="연구소 고르기"
        activeColors={LAB_ORDER.map((id) => LABS[id].color)}
        tabs={LAB_ORDER.map((id) => {
          const lab = LABS[id];
          const first = lab.gauges(data, sun)[0];
          const ms = labMissions(id);
          const done = ms.filter((m) => p.mission[m.id]).length;
          return {
            id,
            emoji: lab.emoji,
            label: lab.title.replace(" 연구소", ""),
            panel: (<div className="grid gap-4"><article className="grid h-full overflow-hidden rounded-[28px] bg-white shadow-[0_6px_0_rgba(232,98,26,0.08)] transition hover:-translate-y-1">
                <span className="relative block bg-[#fff8ee]">
                  <ArtCard slot={BANNER_SLOTS[id]} alt={`${lab.title} 배너`} className="aspect-[3/1] w-full rounded-t-[28px]" />
                  <span className="absolute left-3 top-3 rounded-full px-3 py-1 text-sm font-bold text-white" style={{ background: lab.color }}>
                    {lab.title}
                  </span>
                </span>
                <Link href={`/labs/${id}`} className="group grid content-start gap-3 p-5">
                  <b className="text-xl leading-snug">{lab.bigQuestion}</b>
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
                </Link>
              </article><TopicCardCatalog items={CATALOG[id]} /></div>
            ),
          };
        })}
      />
    </KidPage>
  );
}
