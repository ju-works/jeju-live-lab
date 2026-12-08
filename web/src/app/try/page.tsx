"use client";

// 오늘의 탐구 한 판 (/try): 지금 제주 데이터로 3문제. 예측 → 관찰 → 놀람 → 이름 붙이기를 직접 해 봐요.
// 어린이 앱 원칙: 위에 지금 위치 · 홈/뒤로, 한 화면에 한 가지, 큰 버튼, 짧고 빠른 반응, 2줄 이내 말, 읽어 주기.
// 모은 배움 도장은 이 기기 브라우저에만 저장합니다(로그인 · 이름 없음).
import { ChevronLeft, Home, Volume2, VolumeX } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import CrewAvatar from "@/components/CrewAvatar";
import Windmill from "@/components/Windmill";
import { useNow } from "@/hooks/useNow";
import { buildQuests, finishLine, pickRound, TOPICS, type Quest, type Topic } from "@/lib/quest";
import { windToSpin } from "@/lib/scene";
import { pickKoreanVoice, stopSpeaking } from "@/lib/speech";

type Phase = "predict" | "reveal" | "name";
const STEPS: { id: Phase; label: string }[] = [
  { id: "predict", label: "예측" },
  { id: "reveal", label: "관찰 · 놀람" },
  { id: "name", label: "이름 붙이기" },
];
const STAMP_KEY = "jll-try-stamps";

function loadStamps(): string[] {
  try {
    return JSON.parse(localStorage.getItem(STAMP_KEY) ?? "[]");
  } catch {
    return [];
  }
}

function saveStamp(name: string) {
  try {
    const list = loadStamps();
    if (!list.includes(name)) localStorage.setItem(STAMP_KEY, JSON.stringify([...list, name].slice(-30)));
  } catch {
    /* 저장을 못 해도 놀이는 그대로 */
  }
}

function speak(text: string, on: boolean) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel(); // 꺼도 읽던 소리를 바로 멈춰요
  if (!on) return;
  const u = new SpeechSynthesisUtterance(text.replace(/\n/g, " "));
  u.lang = "ko-KR";
  u.rate = 0.95;
  const voice = pickKoreanVoice(window.speechSynthesis.getVoices());
  if (voice) u.voice = voice;
  window.speechSynthesis.speak(u);
}

/** 관찰 장면: 문제마다 숫자를 눈으로 보이게. */
function Visual({ q, data }: { q: Quest; data: ReturnType<typeof useNow> }) {
  const d = data.status === "ready" ? data.data.layers : null;
  if (q.id === "cold" && d?.coast?.temp != null && d.hallasan?.temp != null) {
    const bar = (t: number) => `${Math.max(8, Math.min(100, ((t + 10) / 40) * 100))}%`;
    return (
      <div className="flex items-end justify-center gap-10" aria-hidden="true">
        {[
          { label: "한라산", t: d.hallasan.temp, c: "#8fb4ff" },
          { label: "바닷가", t: d.coast.temp, c: "#ff8a7a" },
        ].map((x) => (
          <div key={x.label} className="grid justify-items-center gap-1">
            <span className="text-2xl font-bold">{x.t}℃</span>
            <div className="relative h-36 w-8 overflow-hidden rounded-full border-4 border-ink/80 bg-white">
              <div className="absolute bottom-0 w-full rounded-full transition-all duration-1000" style={{ height: bar(x.t), background: x.c }} />
            </div>
            <span className="font-bold">{x.label}</span>
          </div>
        ))}
      </div>
    );
  }
  if (q.id === "windmill" && d?.coast?.wind != null) {
    return (
      <div className="mx-auto w-48">
        <Windmill spin={windToSpin(d.coast.wind)} color="var(--color-energy)" label={`지금 제주 바람 초속 ${d.coast.wind}m로 도는 풍차`} />
      </div>
    );
  }
  if (q.id === "iss") {
    return (
      <div className="mx-auto flex h-40 w-full max-w-xs items-end justify-center gap-6" aria-hidden="true">
        <div className="grid justify-items-center gap-1">
          <div className="h-1 w-10 rounded bg-land" />
          <span className="text-sm font-bold">한라산</span>
        </div>
        <div className="grid justify-items-center gap-1">
          <span className="text-2xl">🛰️</span>
          <div className="w-3 rounded-full bg-gradient-to-t from-space/20 to-space transition-all duration-1000" style={{ height: 120 }} />
          <span className="text-sm font-bold">우주 집</span>
        </div>
      </div>
    );
  }
  return <img src={q.card} alt="" className="mx-auto w-full max-w-xs rounded-2xl" />;
}

export default function TryPage() {
  const now = useNow();
  const data = now.status === "ready" ? now.data : null;
  const all = useMemo(() => buildQuests(data), [data]);
  const [topic, setTopic] = useState<Topic | "mix" | null>(null); // null = 아직 안 고름
  const round = useMemo(() => pickRound(all, 3, topic === "mix" ? null : topic), [all, topic]);

  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<Phase>("predict");
  const [pick, setPick] = useState<string | null>(null);
  const [right, setRight] = useState(0);
  const [done, setDone] = useState(false);
  const [voice, setVoice] = useState(false);
  const [stamps, setStamps] = useState<string[]>([]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStamps(loadStamps());
    return stopSpeaking; // 화면을 나가면 멈춰요
  }, []);

  const q = topic ? round[i] : undefined;
  const correct = q && pick === q.answer;

  // 화면이 바뀔 때 읽어 주기(켰을 때만)
  useEffect(() => {
    if (!q || done) return;
    speak(phase === "predict" ? q.ask : phase === "reveal" ? `${correct ? "맞았어요!" : "앗, 아니었어요!"} ${q.wow}` : q.name, voice);
  }, [q, phase, voice, done, correct]);

  const choose = (key: string) => {
    setPick(key);
    if (key === q?.answer) setRight((n) => n + 1);
    setPhase("reveal");
  };
  const next = () => {
    if (phase === "reveal") {
      if (q) saveStamp(q.name);
      setStamps(loadStamps());
      setPhase("name");
      return;
    }
    if (i + 1 < round.length) {
      setI(i + 1);
      setPick(null);
      setPhase("predict");
    } else setDone(true);
  };
  const back = () => {
    if (phase === "name") setPhase("reveal");
    else if (phase === "reveal") {
      if (pick === q?.answer) setRight((n) => n - 1);
      setPick(null);
      setPhase("predict");
    } else if (i === 0) setTopic(null);
    else if (i > 0) {
      setI(i - 1);
      setPick(null);
      setPhase("name");
    }
  };
  const restart = () => {
    setI(0);
    setPick(null);
    setRight(0);
    setPhase("predict");
    setDone(false);
  };

  const where = !topic ? "탐구 주제 고르기" : done ? "다 했어요" : q ? `${q.topic} 탐구 ${i + 1}/${round.length}` : "준비 중";
  const bubble = !topic
    ? "오늘은 무엇을 탐구할까?\n하나를 골라요!"
    : done
    ? finishLine(right, round.length)
    : !q
      ? now.status === "loading"
        ? "지금 제주 데이터를 받고 있어요…"
        : "오늘은 데이터를 받지 못했어요.\n선생님께 물어보자!"
      : phase === "predict"
        ? "먼저 생각해 보고 골라요.\n틀려도 괜찮아요!"
        : phase === "reveal"
          ? correct
            ? "맞았어요! 진짜 데이터로 확인해 봐요."
            : "앗, 아니었어요!\n그래서 더 재미있어요."
          : "오늘 배운 말에 이름을 붙여요.";

  return (
    <main className="fixed inset-0 z-50 grid grid-rows-[auto_1fr_auto] overflow-y-auto bg-[#f7f2ea] text-ink">
      {/* 위: 지금 위치 · 홈 · 뒤로 · 읽어 주기 */}
      <header className="flex items-center gap-2 border-b border-line bg-white/80 px-3 py-2 backdrop-blur">
        <button type="button" onClick={back} disabled={done || !topic} aria-label="뒤로" className="grid h-11 w-11 place-items-center rounded-full border border-line bg-white disabled:opacity-30">
          <ChevronLeft size={24} />
        </button>
        <Link href="/" aria-label="처음 화면으로" className="grid h-11 w-11 place-items-center rounded-full border border-line bg-white">
          <Home size={22} />
        </Link>
        <p className="min-w-0 flex-1 truncate text-center text-lg font-bold" aria-live="polite">
          {where}
        </p>
        <button type="button" onClick={() => setVoice((v) => !v)} aria-pressed={voice} aria-label="읽어 주기" className={`grid h-11 w-11 place-items-center rounded-full border ${voice ? "border-ink bg-ink text-white" : "border-line bg-white"}`}>
          {voice ? <Volume2 size={22} /> : <VolumeX size={22} />}
        </button>
      </header>

      <section className="mx-auto grid w-full max-w-xl content-start gap-4 px-4 py-4">
        {/* 진행: 문제 점 + 단계 */}
        {q && !done && (
          <div className="grid gap-2">
            <div className="flex justify-center gap-1.5" aria-hidden="true">
              {round.map((r, k) => (
                <span key={r.id} className={`h-2.5 rounded-full transition-all ${k < i ? "w-2.5 bg-ink/60" : k === i ? "w-8" : "w-2.5 bg-line"}`} style={k === i ? { background: q.color } : undefined} />
              ))}
            </div>
            <ol className="flex justify-center gap-1 text-sm">
              {STEPS.map((s) => (
                <li key={s.id} className={`rounded-full px-3 py-1 ${phase === s.id ? "font-bold text-white" : "bg-white text-muted"}`} style={phase === s.id ? { background: q.color } : undefined}>
                  {s.label}
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* 바람귤 + 2줄 말풍선 */}
        <div className="flex items-center gap-3">
          <CrewAvatar id="cosmos" size={88} fullBody className={phase === "reveal" && correct ? "animate-bounce" : ""} />
          <p role="status" className="relative flex-1 whitespace-pre-line rounded-2xl border-2 border-ink/80 bg-white px-4 py-3 text-lg font-bold leading-snug">
            {bubble}
          </p>
        </div>

        {!topic && (
          <div className="grid gap-3">
            <div className="grid grid-cols-2 gap-3">
              {TOPICS.map((t) => {
                const n = all.filter((x) => x.topic === t.topic).length;
                return (
                  <button key={t.topic} type="button" disabled={n === 0} onClick={() => (restart(), setTopic(t.topic))} className="overflow-hidden rounded-2xl border-2 bg-white text-left shadow-[0_4px_0_rgba(25,32,36,0.25)] transition active:translate-y-1 active:shadow-none disabled:opacity-40" style={{ borderColor: t.color }}>
                    <img src={t.card} alt="" className="aspect-[16/10] w-full object-cover" />
                    <span className="block px-3 pt-2 text-xl font-bold" style={{ color: t.color }}>{t.topic}</span>
                    <span className="block px-3 pb-2 text-sm text-muted">{t.hint} · {n}문제</span>
                  </button>
                );
              })}
            </div>
            <button type="button" disabled={all.length === 0} onClick={() => (restart(), setTopic("mix"))} className="min-h-14 rounded-2xl bg-ink text-xl font-bold text-white disabled:opacity-40">
              골고루 섞어서 하기
            </button>
          </div>
        )}

        {q && !done && phase === "predict" && (
          <div className="grid gap-3">
            <img src={q.card} alt="" className="h-36 w-full rounded-2xl border border-line object-cover sm:h-48" />
            <h1 className="whitespace-pre-line text-center text-2xl font-bold leading-snug">{q.ask}</h1>
            <div className="grid gap-2">
              {q.choices.map((c) => (
                <button key={c.key} type="button" onClick={() => choose(c.key)} className="min-h-16 rounded-2xl border-2 border-ink/80 bg-white px-4 text-xl font-bold shadow-[0_4px_0_rgba(25,32,36,0.8)] transition active:translate-y-1 active:shadow-none">
                  {c.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {q && !done && phase === "reveal" && (
          <div className="grid gap-3 rounded-3xl border-2 bg-white p-4" style={{ borderColor: q.color }}>
            <p className="text-center text-sm text-muted">내 예측: {q.choices.find((c) => c.key === pick)?.label} · 정답: {q.choices.find((c) => c.key === q.answer)?.label}</p>
            <Visual q={q} data={now} />
            <p className="text-center text-lg font-bold">{q.reveal}</p>
            <p className="text-center text-2xl font-bold" style={{ color: q.color }}>
              {q.wow}
            </p>
            <p className="text-center text-xs text-muted">출처 {q.source}{data?.demo ? " · 데모(지난 실제 값)" : ""}</p>
          </div>
        )}

        {q && !done && phase === "name" && (
          <div className="grid gap-3">
            <div className="grid justify-items-center gap-2 rounded-3xl border-4 border-dashed bg-white p-5 text-center" style={{ borderColor: q.color }}>
              <span className="grid h-16 w-16 place-items-center rounded-full text-3xl font-bold text-white" style={{ background: q.color }} aria-hidden="true">
                ✓
              </span>
              <p className="text-sm text-muted">배움 도장 받았어요</p>
              <p className="text-2xl font-bold leading-snug">{q.name}</p>
            </div>
            <p className="rounded-2xl bg-white px-4 py-3 text-center">
              <span className="font-bold">미래 연결 · </span>
              {q.future}
            </p>
          </div>
        )}

        {done && (
          <div className="grid gap-3">
            <div className="grid gap-2 rounded-3xl bg-white p-4">
              <p className="text-center text-lg font-bold">
                내 배움 도장 <span className="text-energy">{stamps.length}</span>개
              </p>
              <ul className="grid gap-1.5">
                {stamps.slice(-6).map((s) => (
                  <li key={s} className="rounded-xl bg-mist px-3 py-2">
                    ✓ {s}
                  </li>
                ))}
              </ul>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => (restart(), setTopic(null))} className="min-h-14 rounded-2xl border-2 border-ink/80 bg-white text-lg font-bold">
                다른 주제도 하기
              </button>
              <Link href="/diary" className="grid min-h-14 place-items-center rounded-2xl bg-ink text-lg font-bold text-white">
                일기에 적기
              </Link>
            </div>
            <p className="text-center text-xs text-muted">도장은 이 기기에만 저장돼요. 이름이나 위치는 받지 않아요.</p>
          </div>
        )}
      </section>

      {/* 아래: 다음 버튼은 한 자리에 크게 */}
      {q && !done && phase !== "predict" && (
        <footer className="sticky bottom-0 border-t border-line bg-white/90 px-4 py-3 backdrop-blur">
          <button type="button" onClick={next} className="mx-auto block min-h-14 w-full max-w-xl rounded-2xl text-xl font-bold text-white" style={{ background: q.color }}>
            {phase === "reveal" ? "이름 붙이기 →" : i + 1 < round.length ? "다음 탐구 →" : "도장 모아 보기 →"}
          </button>
        </footer>
      )}
    </main>
  );
}
