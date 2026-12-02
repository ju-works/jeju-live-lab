"use client";

// 한 장의 흐름: 큰 질문 → 내 예측 → 오늘 제주에서는(실제 값) → 나이별 이야기 → 이름 붙이기 → 제주 이야기(출처) → 해 보기 → 미래 연결.
import Link from "next/link";
import { useState } from "react";
import DemoBanner from "@/components/DemoBanner";
import { LAB_COLOR } from "@/components/MissionCard";
import { CHAPTERS, LAYERS } from "@/data/jeju";
import { useNow } from "@/hooks/useNow";
import { AGES, speakable, type AgeKey } from "@/lib/eyeLevel";
import { jejuLive, type Live } from "@/lib/jeju";
import { LABS } from "@/lib/labs";
import { sunAltitudeAt } from "@/lib/sun";

function Spark({ series }: { series: NonNullable<Live["series"]> }) {
  const w = 320;
  const hgt = 70;
  const vs = series.map((p) => p.v);
  const min = Math.min(...vs);
  const max = Math.max(...vs);
  const x = (i: number) => (i / (series.length - 1)) * w;
  const y = (v: number) => hgt - ((v - min) / (max - min || 1)) * (hgt - 10) - 5;
  return (
    <div>
      <svg viewBox={`0 0 ${w} ${hgt}`} preserveAspectRatio="none" className="h-24 w-full" role="img" aria-label="오늘 시간별 예측 물 높이 그래프">
        <polyline points={series.map((p, i) => `${x(i)},${y(p.v)}`).join(" ")} fill="none" stroke="var(--color-sea)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="flex justify-between font-mono text-[11px] text-muted" aria-hidden="true">
        {series.filter((_, i) => i % 6 === 0).map((p) => (
          <span key={p.at}>{p.at}</span>
        ))}
        <span>{series[series.length - 1].at}</span>
      </div>
    </div>
  );
}

export default function ChapterView({ id }: { id: string }) {
  const idx = CHAPTERS.findIndex((c) => c.id === id);
  const c = CHAPTERS[idx];
  const now = useNow();
  const data = now.status === "ready" ? now.data : null;
  const sun = data ? sunAltitudeAt(data.updated_at) : null;
  const live = jejuLive(c.live, data, sun);
  const [age, setAge] = useState<AgeKey>("g34");
  const [guess, setGuess] = useState("");
  const [shown, setShown] = useState(false);
  const layer = LAYERS.find((l) => l.id === c.layer)!;
  const prev = CHAPTERS[idx - 1];
  const next = CHAPTERS[idx + 1];
  const color = LAB_COLOR[c.lab];

  const speak = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(speakable(text));
    u.lang = "ko-KR";
    u.rate = 0.9;
    window.speechSynthesis.speak(u);
  };

  return (
    <main className="mx-auto grid max-w-3xl gap-4 px-4 py-5">
      <nav aria-label="위치" className="text-sm text-muted">
        <Link href="/jeju" className="underline-offset-2 hover:underline">
          제주 자연 교과서
        </Link>{" "}
        / {layer.emoji} {layer.title} / 제{c.no}장
      </nav>

      <header className="grid gap-2 rounded-card p-5 text-white" style={{ background: `linear-gradient(135deg, ${color}, var(--color-basalt))` }}>
        <p className="text-xs opacity-80">
          제{c.no}장 · {LABS[c.lab].emoji} {LABS[c.lab].title}
        </p>
        <h1 className="text-3xl font-bold">
          <span aria-hidden="true">{c.emoji}</span> {c.title}
        </h1>
        <p className="text-lg">🤔 {c.question}</p>
      </header>
      <DemoBanner data={data} />

      <section className="grid gap-2 rounded-card border border-dashed border-line bg-surface p-4">
        <h2 className="font-bold">1. 먼저 내 생각</h2>
        {!shown ? (
          <>
            <input value={guess} onChange={(e) => setGuess(e.target.value)} maxLength={60} placeholder="내 생각을 짧게 적어 봐요 (안 적어도 돼요)" aria-label="내 생각" className="rounded-lg border border-line px-3 py-2" />
            <button type="button" onClick={() => setShown(true)} className="justify-self-start rounded-pill bg-ink px-4 py-2 text-sm text-white">
              이야기 열기 →
            </button>
          </>
        ) : (
          <p className="text-sm text-muted">내 생각: {guess || "(적지 않았어요)"}</p>
        )}
      </section>

      {shown && (
        <>
          {live && (
            <section className="grid gap-1 rounded-card border border-line bg-surface p-4">
              <h2 className="font-bold">2. 오늘 제주에서는</h2>
              <p className="text-sm text-muted">{live.label}</p>
              <p className="text-xl font-bold" style={{ color }}>
                {live.value}
              </p>
              {live.series && <Spark series={live.series} />}
              {live.note && <p className="text-xs text-muted">{live.note}</p>}
            </section>
          )}

          <section className="grid gap-2 rounded-card border border-line bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold">{live ? "3" : "2"}. 이야기</h2>
              <div className="flex flex-wrap gap-1" role="group" aria-label="누가 읽을까요">
                {AGES.map((a) => (
                  <button key={a.key} type="button" aria-pressed={age === a.key} onClick={() => setAge(a.key)} className={`rounded-pill border px-2.5 py-1 text-xs ${age === a.key ? "border-ink bg-ink text-white" : "border-line"}`}>
                    {a.emoji} {a.label}
                  </button>
                ))}
              </div>
            </div>
            <p className={age === "k" ? "text-xl leading-relaxed" : "text-lg leading-relaxed"}>{c.story[age]}</p>
            <button type="button" onClick={() => speak(c.story[age])} className="justify-self-start rounded-pill border border-line px-3 py-1 text-xs">
              🔊 읽어 주기
            </button>
            {age !== "k" && (
              <p className="text-sm">
                <span className="text-muted">🏷️ 이름 붙이기 · </span>
                <b>{c.science}</b>
              </p>
            )}
          </section>

          <section className="grid gap-2 rounded-card border border-line bg-surface p-4">
            <h2 className="font-bold">📌 제주 이야기</h2>
            <ul className="grid list-disc gap-1 pl-5">
              {c.jejuFacts.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <details className="text-xs text-muted">
              <summary className="cursor-pointer">출처 보기</summary>
              <ul className="grid gap-1 pt-1">
                {c.sources.map((s) => (
                  <li key={s.url}>
                    <a href={s.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            </details>
          </section>

          <section className="grid gap-2 rounded-card border border-line bg-surface p-4">
            <h2 className="font-bold">
              ✋ 해 보기 · {c.activity.title} <span className="text-sm font-normal text-muted">({c.activity.minutes}분)</span>
            </h2>
            <ol className="grid list-decimal gap-1 pl-5">
              {c.activity.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </section>

          <section className="grid gap-1 rounded-card p-4" style={{ background: "var(--color-mist)" }}>
            <h2 className="font-bold" style={{ color }}>
              🔭 미래 연결
            </h2>
            <p>{c.future}</p>
            <p className="text-sm text-muted">이어지는 일 · {c.career}</p>
          </section>

          {(
            <div className="flex flex-wrap gap-2">
              {c.related?.map((r) => (
                <Link key={r.href} href={r.href} className="rounded-pill border border-line bg-surface px-3 py-1.5 text-sm">
                  {r.label} →
                </Link>
              ))}
              <Link href={`/labs/${c.lab}`} className="rounded-pill border border-line bg-surface px-3 py-1.5 text-sm">
                {LABS[c.lab].emoji} {LABS[c.lab].title} →
              </Link>
            </div>
          )}
        </>
      )}

      <nav aria-label="다른 장" className="flex justify-between gap-2 border-t border-line pt-3 text-sm">
        {prev ? (
          <Link href={`/jeju/${prev.id}`} className="underline-offset-2 hover:underline">
            ← 제{prev.no}장 {prev.title}
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link href={`/jeju/${next.id}`} className="text-right underline-offset-2 hover:underline">
            제{next.no}장 {next.title} →
          </Link>
        )}
      </nav>
    </main>
  );
}
