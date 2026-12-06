"use client";

// 연구소 화면: 큰 질문 → 탐구 순서(예측 → 관찰 → 놀람 → 이름 붙이기) → 지금 값 → 오늘 이야기(나이별) → 탐구 미션 → 이어지는 일.
import ArtCard from "@/components/ArtCard";
import CrewAvatar from "@/components/CrewAvatar";
import { CREW_OF_LAB } from "@/data/crew";
import { Eye, Lightbulb, Sparkles, Tag, Telescope } from "lucide-react";
import Link from "next/link";
import DemoBanner from "@/components/DemoBanner";
import EyeLevelPanel from "@/components/EyeLevelPanel";
import { InlineIcon, KidCard, KidPage, KidTabs, Stamp, WhereBar } from "@/components/kid/KidUI";
import type { Lab } from "@/data/missions";
import { useNow } from "@/hooks/useNow";
import { useProgress } from "@/hooks/useProgress";
import { LAB_ICON } from "@/lib/icons";
import { LAB_ORDER, LABS, labCareers, labMissions } from "@/lib/labs";
import { sunAltitudeAt } from "@/lib/sun";

const STEPS = [
  [Lightbulb, "예측", "오늘 값이 어떨지 먼저 생각해요"],
  [Eye, "관찰", "지금 값과 3D 제주를 봐요"],
  [Sparkles, "놀람", "내 생각과 달랐던 점을 찾아요"],
  [Tag, "이름 붙이기", "과학자들이 부르는 이름을 알아요"],
] as const;
const BANNER_SLOTS = { energy: "banner-energy", space: "catalog-space-iss", earth: "catalog-earth-tide", bio: "banner-bio" } as const;

export default function LabView({ lab }: { lab: Lab }) {
  const info = LABS[lab];
  const now = useNow();
  const data = now.status === "ready" ? now.data : null;
  const sun = data ? sunAltitudeAt(data.updated_at) : null;
  const p = useProgress();
  const missions = labMissions(lab);
  const hubGauge = info.gauges(data, sun).find((gauge) =>
    ["제주 일사량", "윗세오름 실측 기온", "고산 자외선지수"].includes(gauge.label),
  );

  return (
    <KidPage>
      <WhereBar trail={[{ label: "미래 연구소", href: "/labs" }, { label: info.title, icon: LAB_ICON[lab] }]} />
      <nav aria-label="다른 연구소" className="flex flex-wrap gap-1.5 text-sm">
        {LAB_ORDER.map((id) => (
          <Link
            key={id}
            href={`/labs/${id}`}
            aria-current={id === lab ? "page" : undefined}
            className={`flex min-h-11 items-center rounded-full px-3.5 font-bold shadow-sm ${id === lab ? "text-white" : "bg-white"}`}
            style={id === lab ? { background: LABS[id].color } : undefined}
          >
            <InlineIcon icon={LAB_ICON[id]} size={15} color="currentColor" />
            {LABS[id].title.replace(" 연구소", "")}
          </Link>
        ))}
      </nav>

      {/* 밝은 머리: 그림 + 오늘의 큰 질문을 가장 크게, 소개는 이야기처럼 한 줄 */}
      <header className="grid overflow-hidden rounded-[28px] bg-white shadow-[0_6px_0_rgba(232,98,26,0.08)] sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="grid content-center gap-2 p-5">
          <span className="w-fit rounded-full px-3 py-1 text-sm font-bold text-white" style={{ background: info.color }}>
            {info.title}
          </span>
          <div className="flex items-center gap-2"><CrewAvatar id={CREW_OF_LAB[lab]} size={48} /><h1 className="text-2xl font-bold leading-snug sm:text-3xl">{info.bigQuestion}</h1></div>
          <p className="font-light leading-relaxed text-muted">{info.tagline}</p>
        </div>
        <ArtCard slot={BANNER_SLOTS[lab]} fallback={missions[0]?.image} className="aspect-[16/9] h-28 w-full sm:h-full sm:min-h-32" />
      </header>

      <DemoBanner data={data} />

      <KidTabs
        label="연구소 칸"
        activeColors={[info.color, info.color, info.color]}
        tabs={[
          {
            id: "look",
            emoji: "🔍",
            label: "관찰",
            panel: (
              <>
            {false && hubGauge && (
              <KidCard className="grid gap-1">
                <dl className="flex flex-wrap items-center justify-between gap-2">
                  <dt className="flex items-center gap-2 font-bold">
                    {hubGauge?.label}
                    <span className="rounded-full bg-[#fff4e2] px-2 py-0.5 text-[11px] font-bold text-[#e8621a]">
                      {data?.demo ? "데모(지난 실제 값)" : "실제 관측"}
                    </span>
                  </dt>
                  <dd className="text-xl font-bold" style={{ color: info.color }}>{hubGauge?.value}</dd>
                </dl>
                {hubGauge?.hint && <p className="text-xs leading-relaxed text-muted">{hubGauge?.hint}</p>}
              </KidCard>
            )}
            {(lab === "space" || lab === "energy") && (
              <Link href={lab === "space" ? "/play/iss" : "/play/windmill"} className="flex items-center justify-between gap-3 rounded-[28px] bg-[#fff4e2] p-4 transition hover:-translate-y-0.5">
                <span>
                  <b>{lab === "space" ? "🛰️ 우주 집 잡기" : "🌬️ 후~ 불어서 풍차 돌리기"}</b>
                  <span className="block text-sm text-muted">{lab === "space" ? "오늘 밤 우주 집이 제주 하늘을 지나가는 시각을 알아보고 잡아 봐요." : "내 입김 풍차와 오늘 제주 바람 풍차를 비교해요."}</span>
                </span>
                <span className="shrink-0 rounded-full px-4 py-1.5 text-sm font-bold text-white" style={{ background: info.color }}>
                  바람귤 놀이터 →
                </span>
              </Link>
            )}
            {data && <EyeLevelPanel data={data} sunAltitude={sun} engine={lab} title={`${info.title} · 오늘의 관찰 카드`} />}
              </>
            ),
          },
          {
            id: "missions",
            emoji: "🎯",
            label: "도전",
            panel: (
              <>
            <KidCard className="grid gap-2" aria-labelledby="lab-missions">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="lab-missions" className="font-bold">
                  오늘의 도전
                </h2>
                <p className="text-sm text-muted">
                  {missions.length}개 중 <b className="text-ink">{missions.filter((m) => p.mission[m.id]).length}개</b> 해 봤어요
                </p>
              </div>
              <ul className="grid gap-2 sm:grid-cols-2">
                {missions.map((m) => (
                  <li key={m.id}>
                    <Link href={`/missions/${m.id}`} className="grid grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-3 rounded-3xl bg-[#f7f9fa] p-2 pr-3 hover:bg-[#fff1e4]">
                      <img src={m.image} alt="" width={64} height={40} className="aspect-[8/5] w-16 rounded-2xl object-contain" />
                      <span className="grid min-w-0">
                        <b className="truncate text-sm">{m.title}</b>
                        <span className="truncate text-xs text-muted">
                          {m.kind} · {m.ages.join(" · ")} · {m.minutes}분
                        </span>
                      </span>
                      <Stamp done={!!p.mission[m.id]} small />
                    </Link>
                  </li>
                ))}
              </ul>
            </KidCard>
              </>
            ),
          },
          {
            id: "know",
            emoji: "🧭",
            label: "알아보기",
            panel: (
              <>
            <ol className="grid gap-2 sm:grid-cols-4" aria-label="탐구 순서">
              {STEPS.map(([Icon, t, d], i) => (
                <li key={t} className="grid gap-0.5 rounded-3xl bg-white/95 p-3 shadow-sm">
                  <span className="text-xs font-bold text-[#e0661a]">{i + 1}단계</span>
                  <b>
                    <InlineIcon icon={Icon} /> {t}
                  </b>
                  <span className="text-xs text-muted">{d}</span>
                </li>
              ))}
            </ol>
            <KidCard className="grid gap-2" aria-labelledby="careers">
              <h2 id="careers" className="font-bold">
                <InlineIcon icon={Telescope} />이 연구소와 이어지는 일
              </h2>
              <ul className="flex flex-wrap gap-2">
                {labCareers(lab).map((c) => (
                  <li key={c} className="rounded-full bg-[#fff4e2] px-3 py-1 text-sm">
                    {c}
                  </li>
                ))}
              </ul>
              <p className="text-xs text-muted">미션 카드에 적힌 직업이에요. 미션 내용은 샘플(버전 0)이에요.</p>
            </KidCard>
              </>
            ),
          },
        ]}
      />
    </KidPage>
  );
}
