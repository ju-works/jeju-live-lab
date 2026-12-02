"use client";

// 제주 자연 교과서: 바다(0m)에서 우주까지, 층마다 제주 이야기 카드. 카드마다 오늘의 실제 값 한 줄.
import Link from "next/link";
import DemoBanner from "@/components/DemoBanner";
import { useNow } from "@/hooks/useNow";
import { chapterOfDay, chaptersByLayer, jejuLive } from "@/lib/jeju";
import { LAB_COLOR } from "@/components/MissionCard";
import { sunAltitudeAt } from "@/lib/sun";

export default function JejuBookPage() {
  const now = useNow();
  const data = now.status === "ready" ? now.data : null;
  const sun = data ? sunAltitudeAt(data.updated_at) : null;
  const today = data ? chapterOfDay(new Date(data.updated_at)) : null;

  return (
    <main className="mx-auto grid max-w-5xl gap-4 px-4 py-5">
      <header>
        <h1 className="text-2xl font-bold">📖 제주 자연 교과서</h1>
        <p className="text-sm text-muted">바다에서 우주까지, 제주에만 있는 자연과 과학 이야기 12장. 장마다 오늘의 실제 제주 값이 함께 나와요.</p>
      </header>
      <DemoBanner data={data} />

      {today && (
        <Link href={`/jeju/${today.id}`} className="flex items-center gap-4 rounded-card bg-basalt p-4 text-white hover:opacity-95">
          <span className="text-4xl" aria-hidden="true">{today.emoji}</span>
          <span className="grid">
            <span className="text-xs opacity-80">오늘의 한 장 · 제{today.no}장</span>
            <b className="text-lg">{today.title}</b>
            <span className="text-sm opacity-90">🤔 {today.question}</span>
          </span>
        </Link>
      )}

      <ol className="grid gap-5">
        {chaptersByLayer().map(({ layer, chapters }) => (
          <li key={layer.id} className="grid gap-2 border-l-4 border-line pl-3">
            <h2 className="flex items-baseline gap-2 font-bold">
              <span aria-hidden="true">{layer.emoji}</span> {layer.title}
              {layer.height && <span className="font-mono text-xs font-normal text-muted">{layer.height}</span>}
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {chapters.map((c) => {
                const live = jejuLive(c.live, data, sun);
                return (
                  <li key={c.id}>
                    <Link href={`/jeju/${c.id}`} className="grid h-full content-start gap-1.5 rounded-card border border-line bg-surface p-4 hover:shadow-md" style={{ borderTop: `4px solid ${LAB_COLOR[c.lab]}` }}>
                      <span className="text-xs text-muted">제{c.no}장</span>
                      <b className="text-lg">
                        <span aria-hidden="true">{c.emoji}</span> {c.title}
                      </b>
                      <span className="text-sm">🤔 {c.question}</span>
                      {live && (
                        <span className="mt-1 rounded-lg bg-mist px-2 py-1 text-xs">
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
      <p className="text-xs text-muted">제주 이야기는 장마다 적힌 출처(언론·학술·공공기관 자료, 2026-12-02 확인)를 바탕으로 썼어요. 숫자는 기준 연도와 함께 적었어요.</p>
    </main>
  );
}
