"use client";

// 제주 자연 도감 — 12장을 그림 카드 격자로. 카드마다 그 장 그림(public/jeju/<장 id>.svg) · 장 번호 · 제목 · 큰 질문 한 줄.
// 위의 높이 단추(바다 ~ 우주)로 골라 볼 수 있고, 오늘의 한 장에는 "오늘" 표시. 이야기를 본 장에는 도장(이 기기에만 저장).
import { CREW_OF_CHAPTER, crewImg } from "@/data/crew";
import { Award, BookOpen, ChevronRight, LayoutGrid } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import DemoBanner from "@/components/DemoBanner";
import { KidCard, KidPage, PageHead, Pill, SectionTitle, Stamp } from "@/components/kid/KidUI";
import { LAB_COLOR } from "@/components/MissionCard";
import { CHAPTERS, LAYERS, type Layer } from "@/data/jeju";
import { useNow } from "@/hooks/useNow";
import { useProgress } from "@/hooks/useProgress";
import { LAYER_ICON } from "@/lib/icons";
import { chapterOfDay, jejuLive } from "@/lib/jeju";
import { stampCount } from "@/lib/progress";
import { sunAltitudeAt } from "@/lib/sun";

// 아래(바다)에서 위(우주)로 올라가는 순서
const UP = [...LAYERS].reverse();

export default function JejuBookPage() {
  const now = useNow();
  const data = now.status === "ready" ? now.data : null;
  const sun = data ? sunAltitudeAt(data.updated_at) : null;
  const p = useProgress();
  const [layer, setLayer] = useState<Layer | "all">("all");
  const today = chapterOfDay(data ? new Date(data.updated_at) : new Date());
  const done = stampCount(p, "chapter");
  const shown = CHAPTERS.filter((c) => layer === "all" || c.layer === layer);

  return (
    <KidPage>
      <PageHead icon={BookOpen} title="제주 자연 도감" sub="바다(0m)에서 우주까지, 제주에만 있는 자연과 과학 이야기 12장. 장마다 오늘의 실제 제주 값이 함께 나와요." say="오늘은 어떤 제주 이야기를 볼까?" />
      <DemoBanner data={data} />

      <KidCard className="grid gap-4">
        <SectionTitle
          title="12장 도감"
          sub="그림을 눌러 한 장씩 탐구해요"
          right={
            <span className="flex items-center gap-2 text-sm font-bold">
              <span className="h-2.5 w-24 overflow-hidden rounded-full bg-[#ffe2cc]" aria-hidden="true">
                <span className="block h-full rounded-full bg-[#ff8a3d]" style={{ width: `${(done / CHAPTERS.length) * 100}%` }} />
              </span>
              <span className="text-[#e8621a]">
                {done}/{CHAPTERS.length}장
              </span>
            </span>
          }
        />
        <div className="flex flex-wrap gap-2" role="group" aria-label="높이 고르기">
          <Pill on={layer === "all"} onClick={() => setLayer("all")}>
            <span className="flex items-center gap-1.5">
              <LayoutGrid size={15} aria-hidden="true" /> 전체
            </span>
          </Pill>
          {UP.map((l) => {
            const Icon = LAYER_ICON[l.id];
            return (
              <Pill key={l.id} on={layer === l.id} onClick={() => setLayer(l.id)}>
                <span className="flex items-center gap-1.5">
                  <Icon size={15} aria-hidden="true" /> {l.title}
                </span>
              </Pill>
            );
          })}
        </div>

        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {shown.map((c) => {
            const live = jejuLive(c.live, data, sun);
            const isToday = c.id === today.id;
            return (
              <li key={c.id}>
                <Link
                  href={`/jeju/${c.id}`}
                  className={`group grid h-full content-start overflow-hidden rounded-[22px] bg-[#fff8ee] transition hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(232,98,26,0.15)] ${isToday ? "ring-[3px] ring-[#ff8a3d]" : ""}`}
                >
                  <span className="relative block">
                    <img src={crewImg(CREW_OF_CHAPTER[c.id] ?? "gyul")} alt="" width={320} height={200} className="aspect-[8/5] w-full object-contain bg-[#fdf3e4] p-2" />
                    <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-xs font-extrabold" style={{ color: LAB_COLOR[c.lab] }}>
                      제{c.no}장
                    </span>
                    {isToday && <span className="absolute bottom-2 left-2 rounded-full bg-[#ff8a3d] px-2 py-0.5 text-xs font-extrabold text-white">오늘의 한 장</span>}
                    <span className="absolute right-2 top-2">
                      <Stamp done={!!p.chapter[c.id]} />
                    </span>
                  </span>
                  <span className="grid gap-1 p-3">
                    <b className="flex items-center justify-between gap-1 text-base leading-snug">
                      {c.title}
                      <ChevronRight size={18} className="shrink-0 text-[#ff8a3d] transition group-hover:translate-x-0.5" aria-hidden="true" />
                    </b>
                    <span className="line-clamp-2 text-sm text-muted">{c.question}</span>
                    {live && (
                      <span className="mt-1 w-fit max-w-full truncate rounded-full bg-white px-2.5 py-0.5 text-xs">
                        <span className="text-muted">오늘 · </span>
                        {live.value}
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </KidCard>
      {/* 높이 배지: 한 높이의 장을 모두 보면 배지가 켜져요(보상 · 중간 결과). 이 기기에만 저장. */}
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
      <p className="px-2 text-xs text-muted">제주 이야기는 장마다 적힌 출처(언론·학술·공공기관 자료, 2026-12-02 확인)를 바탕으로 썼어요. 숫자는 기준 연도와 함께 적었어요. 그림: 이 프로젝트에서 직접 그린 그림(CC0).</p>
    </KidPage>
  );
}
