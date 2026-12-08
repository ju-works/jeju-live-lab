"use client";

// 선생님 큰 화면 수업 모드. 한 화면에 한 단계, 글자를 크게. ← → (또는 스페이스) 로 넘기고, Esc 로 나가요.
// 투표 수와 타이머는 이 화면 안에서만 쓰고 저장하지 않습니다.
import { ChevronLeft, ChevronRight, House, Square, Volume2, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import CrewAvatar from "@/components/CrewAvatar";
import Spark from "@/components/Spark";
import { speakable } from "@/lib/eyeLevel";
import { bump, clock, STEP_TITLE, type Step } from "@/lib/lesson";
import { useReadAloud } from "@/lib/speech";

function ReadAloudButton({ text, read }: { text: string; read: ReturnType<typeof useReadAloud> }) {
  const speaking = read.speakingId === "step";
  return (
    <button type="button" onClick={() => read.toggle("step", speakable(text))} className="rounded-pill border border-white/40 px-4 py-2">
      {speaking ? (
        <>
          <Square size={14} className="mr-1 inline" aria-hidden="true" /> 정지
        </>
      ) : (
        <>
          <Volume2 size={14} className="mr-1 inline" aria-hidden="true" /> 읽어 주기
        </>
      )}
    </button>
  );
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

function StepBody({ step, read }: { step: Step; read: ReturnType<typeof useReadAloud> }) {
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
          <ReadAloudButton text={step.question} read={read} />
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
          <ReadAloudButton text={step.text} read={read} />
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
  const read = useReadAloud();

  // read 객체 전체를 넣으면 말하기 시작한 직후 상태가 바뀌며 바로 멈춰 버려 read.stop만 넣습니다.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => read.stop(), [i, read.stop]); // 단계가 바뀌면 읽던 소리도 멈춰요
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => () => read.stop(), [read.stop]); // 화면을 나가면 멈춰요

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
  // 입체 카드: 마우스(또는 손가락) 쪽으로 살짝 기울어요.
  const card = useRef<HTMLDivElement>(null);
  const tilt = (e: React.PointerEvent) => {
    const el = card.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 8}deg`);
    el.style.setProperty("--rx", `${-((e.clientY - r.top) / r.height - 0.5) * 6}deg`);
  };
  const untilt = () => {
    card.current?.style.setProperty("--rx", "0deg");
    card.current?.style.setProperty("--ry", "0deg");
  };

  return (
    <div className="fixed inset-0 z-50 grid grid-rows-[auto_1fr_auto] overflow-hidden bg-[radial-gradient(circle_at_20%_10%,#3a4bb0_0,#1d2559_45%,#141a3d_100%)] text-white">
      {/* 둥실 떠다니는 말랑 방울(배경) */}
      <span aria-hidden="true" className="floaty pointer-events-none absolute -left-10 top-24 h-48 w-48 rounded-full bg-[#ff8a3d]/25 blur-2xl" />
      <span aria-hidden="true" className="floaty-late pointer-events-none absolute bottom-10 right-10 h-64 w-64 rounded-full bg-[#7ec8ff]/20 blur-2xl" />
      <header className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
        <div className="flex items-baseline gap-3">
          <span className="text-xs font-bold text-[#ffd166]">지금 여기</span>
          <span className="text-sm opacity-70">큰 화면 수업 ›</span>
          <span className="font-bold">{title}</span>
          <span className="text-sm opacity-70">› {STEP_TITLE[step.kind]}</span>
          {demo && <span className="rounded-pill bg-energy px-2 py-0.5 text-xs">데모 데이터</span>}
        </div>
        <div className="flex items-center gap-2">
          {extra}
          <Link href="/" aria-label="처음 화면" className="squishy grid h-12 w-12 place-items-center rounded-full bg-white/15">
            <House size={22} aria-hidden="true" />
          </Link>
          <Link href={backHref} className="squishy flex h-12 items-center gap-1 rounded-full bg-white/15 px-4 font-bold">
            <X size={20} aria-hidden="true" /> 나가기
          </Link>
        </div>
      </header>

      <main className="relative grid content-center justify-items-center gap-6 overflow-y-auto px-6 py-4" onPointerMove={tilt} onPointerLeave={untilt}>
        <p className="rounded-pill bg-white/10 px-4 py-1 text-lg">
          {i + 1} / {steps.length} · {STEP_TITLE[step.kind]}
        </p>
        {/* 단계가 바뀌면 말랑하게 튀어나오고(key), 투표·타이머도 새로 시작해요. */}
        <div ref={card} className="tilt-3d w-full max-w-5xl">
          <div key={i} className="squish-in grid justify-items-center rounded-[36px] bg-white/[0.07] px-6 py-8 shadow-[0_30px_60px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.15)]">
            <StepBody step={step} read={read} />
          </div>
        </div>
        {/* 바람귤: 단계가 바뀔 때마다 콩 하고 뛰어요(캐릭터 자리 그대로) */}
        <span key={`m${i}`} className="boing pointer-events-none absolute bottom-2 right-4 hidden md:block" aria-hidden="true">
          <CrewAvatar id="cosmos" size={120} fullBody />
        </span>
      </main>

      <footer className="grid grid-cols-[auto_1fr_auto] items-center gap-4 px-5 py-4">
        <button type="button" onClick={() => go(-1)} disabled={i === 0} className="squishy flex h-14 items-center gap-1 rounded-full bg-white/15 px-6 text-lg font-bold disabled:opacity-30">
          <ChevronLeft size={24} aria-hidden="true" /> 이전
        </button>
        <div className="flex justify-center gap-2" aria-hidden="true">
          {steps.map((s, n) => (
            <span key={n} className={`h-3 rounded-full transition-all duration-300 ${n === i ? "w-10 bg-[#ffd166]" : n < i ? "w-3 bg-white/70" : "w-3 bg-white/25"}`} />
          ))}
        </div>
        <button type="button" onClick={() => go(1)} disabled={i === steps.length - 1} className="squishy flex h-14 items-center gap-1 rounded-full bg-[#ff8a3d] px-7 text-lg font-bold text-white shadow-[0_6px_0_#c9500c] disabled:opacity-30">
          다음 <ChevronRight size={24} aria-hidden="true" />
        </button>
      </footer>
    </div>
  );
}
