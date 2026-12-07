"use client";

// 제주 자연 도감 — 12장을 그림 카드 격자로. 카드마다 그 장 그림(public/jeju/<장 id>.svg) · 장 번호 · 제목 · 큰 질문 한 줄.
// 위의 높이 단추(바다 ~ 우주)로 골라 볼 수 있고, 오늘의 한 장에는 "오늘" 표시. 이야기를 본 장에는 도장(이 기기에만 저장).
import { Award, BookOpen, ChevronRight, Hand, Lightbulb, Rocket, Tag } from "lucide-react";
import Link from "next/link";
import ArtCard from "@/components/ArtCard";
import DemoBanner from "@/components/DemoBanner";
import { AgeSwitch, FlowSteps, KidCard, KidPage, PageHead, KidTabs, SectionTitle, Stamp, useAgeBand, WhereBar } from "@/components/kid/KidUI";
import { LAB_COLOR } from "@/components/MissionCard";
import WonderBox from "@/components/WonderBox";
import TopicCardCatalog from "@/components/TopicCardCatalog";
import { CHAPTERS, LAYERS, type Layer } from "@/data/jeju";
import { useNow } from "@/hooks/useNow";
import { useProgress } from "@/hooks/useProgress";
import { APPROVED_TOPIC_ART, artSlot } from "@/lib/art";
import { LAYER_ICON } from "@/lib/icons";
import { chapterOfDay, jejuLive } from "@/lib/jeju";
import { stampCount } from "@/lib/progress";
import { sunAltitudeAt } from "@/lib/sun";

// 아래(바다)에서 위(우주)로 올라가는 순서
const UP = [...LAYERS].reverse();
// 장 화면(ChapterView)의 단계와 같은 순서: 예측 → 관찰 → 놀람 → 이름 붙이기 → 미래 연결
const CHAPTER_FLOW = [
  { label: "질문 · 예측", icon: Lightbulb },
  { label: "이야기", icon: BookOpen },
  { label: "오늘 제주 값", icon: Tag },
  { label: "해 보기", icon: Hand },
  { label: "미래 연결", icon: Rocket },
];

const NATURE_CATALOG = [
  { slot: "catalog-jeju-sea", title: "바다와 물때", description: "밀물·썰물과 바닷가 관측값을 함께 살펴봐요.", ratio: "card" as const },
  { slot: "catalog-jeju-gotjawal", title: "곶자왈 관찰", description: "숲의 빛과 습도, 살아 있는 자연을 천천히 찾아봐요.", ratio: "card" as const },
  { slot: "catalog-jeju-oreum", title: "오름과 높이", description: "높이가 달라지면 기온과 풍경이 어떻게 달라지는지 봐요.", ratio: "card" as const },
  { slot: "catalog-jeju-hallasan", title: "한라산 이야기", description: "제주 바다에서 한라산까지 이어지는 자연의 변화를 살펴봐요.", ratio: "card" as const },
  { slot: "catalog-jeju-sky", title: "하늘과 작은 위성", description: "구름·달·위성 자료를 오늘의 제주 관측과 연결해요.", ratio: "card" as const },
  { slot: "catalog-jeju-spring", title: "용천수와 바다", description: "땅속 물이 바닷가로 나오는 길을 상상하고 관찰해요.", ratio: "card" as const },
] as const;

export default function JejuBookPage() {
  const now = useNow();
  const data = now.status === "ready" ? now.data : null;
  const sun = data ? sunAltitudeAt(data.updated_at) : null;
  const p = useProgress();
  const today = chapterOfDay(data ? new Date(data.updated_at) : new Date());
  const done = stampCount(p, "chapter");
  const [band] = useAgeBand();

  const bar = (
    <span className="flex items-center gap-2 text-sm font-bold">
      <span className="h-2.5 w-24 overflow-hidden rounded-full bg-[#ffe2cc]" aria-hidden="true">
        <span className="block h-full rounded-full bg-[#ff8a3d]" style={{ width: `${(done / CHAPTERS.length) * 100}%` }} />
      </span>
      <span className="text-[#e8621a]">
        {done}/{CHAPTERS.length}장
      </span>
    </span>
  );
  const GROUPS: { id: string; emoji: string; label: string; layers: Layer[] }[] = [
    { id: "sea", emoji: "🌊", label: "바다", layers: ["sea", "coast"] },
    { id: "mountain", emoji: "⛰️", label: "산", layers: ["midland", "hallasan"] },
    { id: "sky", emoji: "🚀", label: "하늘", layers: ["sky", "space"] },
  ];
  const inGroup = (g: { layers: Layer[] }) => CHAPTERS.filter((c) => g.layers.includes(c.layer));


  return (
    <KidPage>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <WhereBar trail={[{ label: "제주 자연 도감", icon: BookOpen }]} back="/" big={band === "low"} />
        <AgeSwitch />
      </div>
      {band === "low" ? (
        <PageHead icon={BookOpen} crew="sprout" theme="jeju" title="제주 자연 도감" say="오늘은 어떤 제주 이야기를 볼까?" />
      ) : (
        <PageHead icon={BookOpen} crew="sprout" theme="jeju" title="제주 자연 도감" sub="바다(0m)에서 우주까지, 제주에만 있는 자연과 과학 이야기 12장. 장마다 오늘의 실제 제주 값이 함께 나와요." say="높이별로 골라서 탐구해 보자!" mood="think" />
      )}
      <DemoBanner data={data} />
      <KidTabs
        label="도감 칸"
        tabs={[
          {
            id: "today",
            emoji: "📖",
            label: "오늘",
            panel:
              band === "low" ? (
                <Link href={`/jeju/${today.id}`} className="art-card rise-in group grid overflow-hidden rounded-[32px] bg-white shadow-[0_8px_30px_rgba(28,35,39,0.08)] md:grid-cols-[1.3fr_1fr]">
                  <ArtCard slot={APPROVED_TOPIC_ART[today.id] ?? artSlot("chapter", today.id)} fallback={`/jeju/${today.id}.svg`} emoji={today.emoji} className="aspect-[8/5] max-h-[18dvh] min-h-[110px] w-full md:max-h-[42dvh]" />
                  <span className="grid content-center gap-1.5 p-3.5 sm:gap-3 sm:p-6">
                    <span className="w-fit rounded-full bg-[#ff8a3d] px-3 py-0.5 text-xs font-extrabold text-white sm:py-1 sm:text-sm">오늘의 한 장</span>
                    <b className="text-lg leading-snug sm:text-2xl">{today.question}</b>
                    <span className="flex min-h-11 w-fit items-center gap-1 rounded-full bg-[#5a2a10] px-5 text-base font-extrabold text-white sm:min-h-14 sm:px-6 sm:text-lg">
                      시작! <ChevronRight size={20} aria-hidden="true" />
                    </span>
                  </span>
                </Link>
              ) : (
                <KidCard className="grid gap-4">
                  <SectionTitle title="12장 도감" sub="바다에서 우주까지, 높이별로 한눈에" right={bar} />
                  <FlowSteps title="한 장의 탐구 흐름" steps={CHAPTER_FLOW} />
                </KidCard>
              ),
          },
          {
            id: "wonder",
            emoji: "🤔",
            label: "궁금증",
            panel: <div className="grid gap-4"><WonderBox first={today.id} /><TopicCardCatalog title="자연 도감 그림카드" items={NATURE_CATALOG} /></div>,
          },
          {
            id: "stories",
            emoji: "🗂️",
            label: "이야기",
            panel: (
              <KidTabs
                label="높이별 이야기"
                tabs={GROUPS.map((g) => ({
                  id: g.id,
                  emoji: g.emoji,
                  label: g.label,
                  panel:
              band === "low" ? (
                <KidCard className="grid gap-3 !p-3 sm:!p-4">
                  <SectionTitle title="그림을 눌러 봐!" right={bar} />
                  <ul className="flex snap-x gap-3 overflow-x-auto pb-2 sm:grid sm:grid-cols-2 sm:overflow-visible">
                    {inGroup(g).map((c, i) => {
                      const live = jejuLive(c.live, data, sun);
                      return (
                        <li key={c.id} className="rise-in w-[82%] shrink-0 snap-start sm:w-auto" style={{ "--d": `${Math.min(i, 8) * 60}ms` } as React.CSSProperties}>
                          <Link href={`/jeju/${c.id}`} className={`art-card grid h-full content-start overflow-hidden rounded-[28px] bg-[#fff8ee] ${c.id === today.id ? "ring-[3px] ring-[#ff8a3d]" : ""}`}>
                            <span className="relative block">
                              <ArtCard slot={APPROVED_TOPIC_ART[c.id] ?? artSlot("chapter", c.id)} fallback={`/jeju/${c.id}.svg`} emoji={c.emoji} className="aspect-[8/5] w-full" />
                              <span className="absolute right-3 top-3">
                                <Stamp done={!!p.chapter[c.id]} />
                              </span>
                            </span>
                            <span className="grid gap-1.5 p-3">
                              <b className="text-base leading-snug">{c.title}</b>
                              <span className="text-sm leading-snug">{c.question}</span>
                              {live && (
                                <span className="w-fit max-w-full truncate rounded-full bg-white px-3 py-1 text-sm">
                                  <span className="text-muted">오늘 · </span>
                                  {live.value}
                                </span>
                              )}
                              <span className="mt-1 flex min-h-11 w-fit items-center gap-1 rounded-full bg-[#ff8a3d] px-4 text-sm font-bold text-white">
                                보러 가기 <ChevronRight size={18} aria-hidden="true" />
                              </span>
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </KidCard>
              ) : (
                <KidCard className="grid gap-4">
                  <SectionTitle title={`${g.label} 이야기`} right={bar} />
                  {UP.filter((l) => g.layers.includes(l.id)).map((l) => {
                    const Icon = LAYER_ICON[l.id];
                    const list = CHAPTERS.filter((c) => c.layer === l.id);
                    if (!list.length) return null;
                    return (
                      <section key={l.id} className="grid gap-2">
                        <h3 className="flex items-center gap-2 border-b border-[#f3e6d6] pb-1 text-base font-extrabold">
                          <Icon size={18} className="text-[#e8621a]" aria-hidden="true" /> {l.title}
                          {l.height && <span className="text-xs font-normal text-muted">{l.height}</span>}
                          <span className="ml-auto text-xs font-bold text-muted">
                            {list.filter((c) => p.chapter[c.id]).length}/{list.length}장
                          </span>
                        </h3>
                        <ul className="grid gap-2 md:grid-cols-2">
                          {list.map((c, i) => {
                            const live = jejuLive(c.live, data, sun);
                            return (
                              <li key={c.id} className="rise-in" style={{ "--d": `${i * 60}ms` } as React.CSSProperties}>
                                <Link href={`/jeju/${c.id}`} className={`art-card group flex h-full items-center gap-3 rounded-[18px] bg-[#fffaf3] p-2 pr-3 hover:bg-[#fff3e6] ${c.id === today.id ? "ring-2 ring-[#ff8a3d]" : ""}`}>
                                  <ArtCard slot={APPROVED_TOPIC_ART[c.id] ?? artSlot("chapter", c.id)} fallback={`/jeju/${c.id}.svg`} emoji={c.emoji} className="aspect-[8/5] w-28 shrink-0 rounded-xl" />
                                  <span className="grid min-w-0 flex-1 gap-0.5">
                                    <span className="flex items-center gap-1.5 text-xs font-extrabold" style={{ color: LAB_COLOR[c.lab] }}>
                                      제{c.no}장{c.id === today.id && <span className="rounded-full bg-[#ff8a3d] px-1.5 text-white">오늘</span>}
                                    </span>
                                    <b className="truncate text-sm">{c.title}</b>
                                    <span className="line-clamp-1 text-xs text-muted">{c.question}</span>
                                    {live && <span className="truncate text-xs">오늘 · {live.value}</span>}
                                  </span>
                                  <Stamp done={!!p.chapter[c.id]} small />
                                  <ChevronRight size={16} className="shrink-0 text-[#ff8a3d] transition group-hover:translate-x-0.5" aria-hidden="true" />
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      </section>
                    );
                  })}
                </KidCard>
                  ),
                }))}
              />
            ),
          },
          {
            id: "badge",
            emoji: "🏅",
            label: "배지",
            panel: (
              <KidCard className="grid gap-3">
                <SectionTitle icon={Award} title="높이 배지" sub="한 높이의 장을 모두 보면 배지를 받아요" />
                <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {UP.map((l) => {
                    const Icon = LAYER_ICON[l.id];
                    const list = CHAPTERS.filter((c) => c.layer === l.id);
                    const seen = list.filter((c) => p.chapter[c.id]).length;
                    const got = list.length > 0 && seen === list.length;
                    return (
                      <li key={l.id} className={`grid justify-items-center gap-1 rounded-[20px] p-3 text-center ${got ? "bg-[#fff3e6]" : "bg-[#f7f2ea]"}`}>
                        <span className={`grid h-12 w-12 place-items-center rounded-full ${got ? "bg-[#ff8a3d] text-white shadow" : "border-2 border-dashed border-[#e9d8c2] text-[#c9b8a6]"}`}>
                          <Icon size={22} aria-hidden="true" />
                        </span>
                        <b className="text-sm">{l.title}</b>
                        <span className="text-xs text-muted">{got ? "받았어요!" : `${seen}/${list.length}장`}</span>
                      </li>
                    );
                  })}
                </ul>
              </KidCard>
            ),
          },
        ]}
      />
      <p className="px-2 text-xs text-muted">제주 이야기는 장마다 적힌 출처(언론·학술·공공기관 자료, 2026-12-02 확인)를 바탕으로 썼어요. 숫자는 기준 연도와 함께 적었어요. 그림: 이 프로젝트에서 직접 그린 그림(CC0).</p>
    </KidPage>
  );
}
