"use client";

// 제주 자연 교과서 — "오늘 중심" 구성: 맨 위 어제 · 오늘 · 내일 탐구(오늘만 크게), 아래는 바다(0m)에서 우주까지 12장 사다리 길.
// 내가 이야기를 본 장에는 도장(이 기기에만 저장). 장마다 오늘의 실제 값 한 줄.
import Link from "next/link";
import DemoBanner from "@/components/DemoBanner";
import Mascot from "@/components/Mascot";
import { KidCard, KidPage, PageHead, Stamp } from "@/components/kid/KidUI";
import { LAB_COLOR } from "@/components/MissionCard";
import { CHAPTERS } from "@/data/jeju";
import { useNow } from "@/hooks/useNow";
import { useProgress } from "@/hooks/useProgress";
import { chapterOfDay, chaptersByLayer, jejuLive } from "@/lib/jeju";
import { stampCount } from "@/lib/progress";
import { sunAltitudeAt } from "@/lib/sun";

export default function JejuBookPage() {
  const now = useNow();
  const data = now.status === "ready" ? now.data : null;
  const sun = data ? sunAltitudeAt(data.updated_at) : null;
  const p = useProgress();
  const base = data ? new Date(data.updated_at) : new Date();
  const day = (n: number) => chapterOfDay(new Date(base.getTime() + n * 86400000));
  const lessons = [
    { tag: "어제 탐구", ch: day(-1) },
    { tag: "오늘 탐구", ch: day(0) },
    { tag: "내일 탐구", ch: day(1) },
  ];
  const done = stampCount(p, "chapter");

  return (
    <KidPage>
      <PageHead emoji="📖" title="제주 자연 교과서" sub="바다(0m)에서 우주까지, 제주에만 있는 자연과 과학 이야기 12장. 장마다 오늘의 실제 제주 값이 함께 나와요." say="오늘은 어떤 제주 이야기를 볼까?" />
      <DemoBanner data={data} />

      <KidCard className="grid gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-bold">📅 오늘의 탐구</h2>
          <p className="text-sm text-muted">
            12장 중 <b className="text-ink">{done}장</b> 봤어요
          </p>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-[#f1e6d8]" aria-hidden="true">
          <div className="h-full rounded-full bg-[#ff8a3d]" style={{ width: `${(done / CHAPTERS.length) * 100}%` }} />
        </div>
        <div className="grid gap-3 sm:grid-cols-[1fr_1.4fr_1fr]">
          {lessons.map(({ tag, ch }, i) => {
            const main = i === 1;
            return (
              <Link key={tag} href={`/jeju/${ch.id}`} className={`relative grid content-start gap-2 overflow-hidden rounded-3xl p-4 transition hover:-translate-y-0.5 ${main ? "bg-[#ff8a3d] text-white" : "bg-[#fff1e4]"}`}>
                <span className="flex items-center justify-between">
                  <span className={`w-fit rounded-full px-2.5 py-0.5 text-xs font-bold ${main ? "bg-white/25" : "bg-white"}`}>{tag}</span>
                  <Stamp done={!!p.chapter[ch.id]} small />
                </span>
                <span className="text-3xl" aria-hidden="true">
                  {ch.emoji}
                </span>
                <b className={main ? "text-lg" : ""}>
                  제{ch.no}장 {ch.title}
                </b>
                <span className={`text-sm ${main ? "" : "text-muted"}`}>{ch.question}</span>
                {main && <span className="mt-1 w-fit rounded-full bg-[#5a2a10] px-4 py-1.5 text-sm font-bold">탐구하기 →</span>}
                {main && (
                  <span className="absolute -bottom-3 -right-3 opacity-95">
                    <Mascot size={86} mood="wow" spin={false} />
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </KidCard>

      <KidCard className="grid gap-3">
        <h2 className="font-bold">
          🪜 제주 사다리 길 <span className="text-sm font-normal text-muted">· 아래 바다에서 위 우주까지 올라가요</span>
        </h2>
        <ol className="relative grid gap-4">
          <span className="absolute bottom-2 left-[19px] top-2 w-1 rounded-full bg-[#f1e6d8]" aria-hidden="true" />
          {chaptersByLayer().map(({ layer, chapters }) => (
            <li key={layer.id} className="relative grid gap-2 pl-12">
              <span className="absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-full bg-white text-xl shadow" aria-hidden="true">
                {layer.emoji}
              </span>
              <h3 className="flex items-baseline gap-2 pt-2 font-bold">
                {layer.title}
                {layer.height && <span className="font-mono text-xs font-normal text-muted">{layer.height}</span>}
              </h3>
              <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {chapters.map((c) => {
                  const live = jejuLive(c.live, data, sun);
                  const seen = !!p.chapter[c.id];
                  return (
                    <li key={c.id}>
                      <Link
                        href={`/jeju/${c.id}`}
                        className={`grid h-full content-start gap-1 rounded-3xl p-3 transition hover:-translate-y-0.5 ${seen ? "bg-[#fff1e4]" : "bg-[#f7f9fa]"}`}
                        style={{ borderLeft: `5px solid ${LAB_COLOR[c.lab]}` }}
                      >
                        <span className="flex items-center justify-between text-xs text-muted">
                          제{c.no}장 <Stamp done={seen} small />
                        </span>
                        <b>
                          <span aria-hidden="true">{c.emoji}</span> {c.title}
                        </b>
                        <span className="text-sm text-muted">{c.question}</span>
                        {live && (
                          <span className="mt-1 w-fit rounded-full bg-white px-2.5 py-0.5 text-xs">
                            <span className="text-muted">오늘 · </span>
                            {live.value}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ol>
      </KidCard>
      <p className="px-2 text-xs text-muted">제주 이야기는 장마다 적힌 출처(언론·학술·공공기관 자료, 2026-12-02 확인)를 바탕으로 썼어요. 숫자는 기준 연도와 함께 적었어요.</p>
    </KidPage>
  );
}
