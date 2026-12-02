"use client";

// 선생님 큰 화면 수업 모드. 한 화면에 한 단계, 글자를 크게. ← → (또는 스페이스) 로 넘기고, Esc 로 나가요.
// 투표 수와 타이머는 이 화면 안에서만 쓰고 저장하지 않습니다.
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Spark from "@/components/Spark";
import { speakable } from "@/lib/eyeLevel";
import { bump, clock, STEP_TITLE, type Step } from "@/lib/lesson";

function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(speakable(text));
  u.lang = "ko-KR";
  u.rate = 0.9;
  window.speechSynthesis.speak(u);
}

function Timer({ seconds }: { seconds: number }) {
  const [left, setLeft] = useState(seconds);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => clearInterval(t);
  }, [running]);
  const done = left === 0;
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <span className={`font-mono text-6xl font-bold tabular-nums ${done ? "text-energy" : ""}`} aria-live="polite">
        {done ? "끝!" : clock(left)}
      </span>
      <button type="button" onClick={() => setRunning((r) => !r)} className="rounded-pill border border-white/40 px-4 py-2 text-lg">
        {running ? "⏸ 잠깐" : "▶ 시작"}
      </button>
      <button
        type="button"
        onClick={() => {
          setRunning(false);
          setLeft(seconds);
        }}
        className="rounded-pill border border-white/40 px-4 py-2 text-lg"
      >
        ↺ 처음부터
      </button>
    </div>
  );
}

function Vote({ options }: { options: string[] }) {
  const [counts, setCounts] = useState(() => options.map(() => 0));
  const total = counts.reduce((a, b) => a + b, 0);
  return (
    <div className="grid w-full max-w-3xl gap-3">
      {options.map((o, i) => (
        <div key={o} className="grid grid-cols-[1fr_auto] items-center gap-3 rounded-card bg-white/10 p-3">
          <div className="grid gap-1">
            <span className="text-2xl">{o}</span>
            <div className="h-3 overflow-hidden rounded-pill bg-white/10" aria-hidden="true">
              <div className="h-full bg-white/80 transition-[width]" style={{ width: total ? `${(counts[i] / total) * 100}%` : "0%" }} />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setCounts((c) => bump(c, i, -1))} className="h-10 w-10 rounded-full border border-white/40 text-xl" aria-label={`${o} 한 명 빼기`}>
              −
            </button>
            <span className="w-12 text-center font-mono text-3xl tabular-nums">{counts[i]}</span>
            <button type="button" onClick={() => setCounts((c) => bump(c, i, 1))} className="h-10 w-10 rounded-full bg-white text-xl text-ink" aria-label={`${o} 한 명 더하기`}>
              +
            </button>
          </div>
        </div>
      ))}
      <p className="text-center text-sm opacity-70">손을 든 친구 수를 눌러 세어요. 저장하지 않아요.</p>
    </div>
  );
}

function StepBody({ step }: { step: Step }) {
  switch (step.kind) {
    case "question":
      return (
        <div className="grid justify-items-center gap-5 text-center">
          {step.image ? (
            <img src={step.image} alt="" className="max-h-56 rounded-card" />
          ) : (
            <span className="text-8xl" aria-hidden="true">{step.emoji}</span>
          )}
          <p className="text-2xl opacity-80">{step.title}</p>
          <p className="max-w-4xl text-4xl font-bold leading-snug md:text-5xl">{step.question}</p>
          <button type="button" onClick={() => speak(step.question)} className="rounded-pill border border-white/40 px-4 py-2">
            🔊 읽어 주기
          </button>
        </div>
      );
    case "vote":
      return (
        <div className="grid w-full justify-items-center gap-5">
          <p className="max-w-4xl text-center text-3xl font-bold">{step.prompt}</p>
          <Vote options={step.options} />
        </div>
      );
    case "talk":
      return (
        <div className="grid justify-items-center gap-6 text-center">
          <p className="max-w-4xl text-4xl font-bold leading-snug">{step.prompt}</p>
          <p className="text-2xl opacity-80">짝과 1분 동안 내 생각을 이야기해요.</p>
          <Timer seconds={step.seconds} />
        </div>
      );
    case "check":
      return <p className="max-w-4xl text-center text-4xl leading-snug">✅ {step.text}</p>;
    case "reveal":
      return (
        <div className="grid w-full max-w-4xl justify-items-center gap-4 text-center">
          <p className="text-2xl opacity-80">{step.label}</p>
          <p className="text-4xl font-bold leading-snug text-[#ffd166] md:text-6xl">{step.value ?? "—"}</p>
          {step.series && (
            <div className="w-full rounded-card bg-white p-4 text-ink">
              <Spark series={step.series} big />
            </div>
          )}
          {step.note && <p className="text-xl opacity-80">{step.note}</p>}
        </div>
      );
    case "story":
      return (
        <div className="grid justify-items-center gap-5 text-center">
          <p className="max-w-4xl text-4xl leading-relaxed">{step.text}</p>
          <button type="button" onClick={() => speak(step.text)} className="rounded-pill border border-white/40 px-4 py-2">
            🔊 읽어 주기
          </button>
        </div>
      );
    case "facts":
      return (
        <ul className="grid max-w-4xl list-disc gap-4 pl-8 text-3xl leading-snug">
          {step.facts.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      );
    case "activity":
      return (
        <div className="grid w-full max-w-4xl gap-5">
          <p className="text-center text-4xl font-bold">✋ {step.title}</p>
          <ol className="grid list-decimal gap-3 pl-10 text-3xl leading-snug">
            {step.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <Timer seconds={step.minutes * 60} />
        </div>
      );
    case "name":
      return (
        <div className="grid justify-items-center gap-4 text-center">
          <p className="text-2xl opacity-80">우리가 본 것을 과학자들은 이렇게 불러요</p>
          <p className="text-5xl font-bold md:text-7xl">🏷️ {step.name}</p>
        </div>
      );
    case "future":
      return (
        <div className="grid max-w-4xl justify-items-center gap-5 text-center">
          <p className="text-4xl leading-snug">🔭 {step.text}</p>
          <p className="rounded-pill bg-white/15 px-5 py-2 text-2xl">이어지는 일 · {step.career}</p>
        </div>
      );
  }
}

export default function LessonPlayer({ title, steps, backHref, demo, extra }: { title: string; steps: Step[]; backHref: string; demo: boolean; extra?: React.ReactNode }) {
  const [i, setI] = useState(0);
  const go = useCallback((d: number) => setI((n) => Math.min(steps.length - 1, Math.max(0, n + d))), [steps.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowRight" || e.key === "PageDown" || (e.key === " " && tag !== "BUTTON")) {
        e.preventDefault();
        go(1);
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        go(-1);
      } else if (e.key === "Escape") {
        window.location.href = backHref;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, backHref]);

  const step = steps[Math.min(i, steps.length - 1)];

  return (
    <div className="fixed inset-0 z-50 grid grid-rows-[auto_1fr_auto] bg-basalt text-white">
      <header className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
        <div className="flex items-baseline gap-3">
          <span className="font-mono text-xs tracking-widest opacity-60">JEJU LIVE LAB · 수업</span>
          <span className="font-bold">{title}</span>
          {demo && <span className="rounded-pill bg-energy px-2 py-0.5 text-xs">데모 데이터</span>}
        </div>
        <div className="flex items-center gap-2">
          {extra}
          <Link href={backHref} className="rounded-pill border border-white/30 px-3 py-1 text-sm">
            ✕ 나가기
          </Link>
        </div>
      </header>

      <main className="grid content-center justify-items-center gap-6 overflow-y-auto px-6 py-4">
        <p className="rounded-pill bg-white/10 px-4 py-1 text-lg">
          {i + 1} / {steps.length} · {STEP_TITLE[step.kind]}
        </p>
        {/* 단계가 바뀌면 투표·타이머를 새로 시작하도록 key 를 줍니다. */}
        <StepBody key={i} step={step} />
      </main>

      <footer className="grid grid-cols-[auto_1fr_auto] items-center gap-4 px-5 py-4">
        <button type="button" onClick={() => go(-1)} disabled={i === 0} className="rounded-pill border border-white/30 px-5 py-3 text-lg disabled:opacity-30">
          ← 이전
        </button>
        <div className="flex justify-center gap-2" aria-hidden="true">
          {steps.map((s, n) => (
            <span key={n} className={`h-2.5 rounded-full transition-all ${n === i ? "w-8 bg-white" : "w-2.5 bg-white/30"}`} />
          ))}
        </div>
        <button type="button" onClick={() => go(1)} disabled={i === steps.length - 1} className="rounded-pill bg-white px-5 py-3 text-lg font-bold text-ink disabled:opacity-30">
          다음 →
        </button>
      </footer>
    </div>
  );
}
