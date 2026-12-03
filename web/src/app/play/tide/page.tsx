"use client";

// 놀이: 밀물·썰물 하루 그래프 (/play/tide). 바람귤을 끌어 "바닷물이 가장 낮을 때"를 예측하고,
// 오늘 조위 예측표(국립해양조사원)로 그린 곡선과 정답을 확인해요. 값이 없으면 그리지 않아요.
import Link from "next/link";
import { useRef, useState } from "react";
import DemoBanner from "@/components/DemoBanner";
import Mascot from "@/components/Mascot";
import MoonTideWeek from "@/components/MoonTideWeek";
import { useNow } from "@/hooks/useNow";
import { judgeTide, lowTides, tideSeries } from "@/lib/tide";
import { Chip, Panel, SectionHead, Source, Tabs } from "@/components/ui/Kit";

const W = 320;
const H = 150;
const PAD = 14;
const x = (h: number) => PAD + (h / 23) * (W - PAD * 2);

export default function TidePlayPage() {
  const now = useNow();
  const data = now.status === "ready" ? now.data : null;
  const sea = data?.layers.sea ?? null;
  const s = tideSeries(sea?.tide_predicted);
  const lows = lowTides(s);

  const [view, setView] = useState<"day" | "week">("day");
  const [guess, setGuess] = useState(12);
  const [shown, setShown] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const result = shown ? judgeTide(s, guess) : null;

  const min = Math.min(...s.map((p) => p.cm));
  const max = Math.max(...s.map((p) => p.cm));
  const y = (cm: number) => PAD + (1 - (cm - min) / Math.max(1, max - min)) * (H - PAD * 2);
  const line = s.map((p) => `${x(p.h).toFixed(1)},${y(p.cm).toFixed(1)}`).join(" ");

  const dragTo = (clientX: number) => {
    if (shown || !box.current) return;
    const r = box.current.getBoundingClientRect();
    const sx = ((clientX - r.left) / r.width) * W; // 그림 안 x
    const h = Math.round(((sx - PAD) / (W - PAD * 2)) * 23);
    setGuess(Math.max(0, Math.min(23, h)));
  };

  return (
    <main className="mx-auto grid max-w-3xl gap-4 px-4 py-5">
      <header className="flex items-center gap-3">
        <img src="/missions/l02-tide-in-out.svg" alt="" className="hidden w-36 rounded-2xl sm:block" />
        <div>
          <h1 className="text-2xl font-bold">밀물·썰물 하루 그래프</h1>
          <p className="text-sm text-muted">1 ~ 5학년 · 5분 · 바닷물이 가장 낮아질 때를 예측하고 오늘 그래프로 확인해요.</p>
        </div>
      </header>
      <DemoBanner data={data} />
      <Tabs
        value={view}
        onChange={setView}
        items={[
          { id: "day", label: "오늘 하루 그래프" },
          { id: "week", label: "일주일 달과 바다" },
        ]}
      />

      {view === "day" && now.status === "loading" && <p className="text-sm text-muted">바다 자료를 받고 있어요…</p>}
      {view === "day" && data && s.length < 6 && <p className="rounded-card border border-line bg-surface p-4">오늘 물 높이 예측표를 받지 못해서 그래프를 그리지 않았어요. 선생님께 물어보자!</p>}

      {view === "day" && s.length >= 6 && (
        <Panel>
          <SectionHead title="오늘 바닷물 예측" sub="가장 낮을 때는 언제?" right={<Chip tone="sea">{shown ? "정답 공개" : "예측 중"}</Chip>} />
          <div className="flex items-center gap-2">
            <Mascot size={52} mood={!shown ? "think" : result?.ok ? "wow" : "hi"} className={result?.ok ? "animate-bounce" : ""} />
            <p role="status" className="flex-1 whitespace-pre-line rounded-2xl border-2 border-[#ffd9a8] bg-[#fff8ee] px-3 py-2 font-bold leading-snug">
              {!shown
                ? "바람귤을 끌어서 바닷물이\n가장 낮을 시각에 놓아요!"
                : result?.ok
                  ? `맞았어요! ${result.low.h}시쯤 가장 낮아요.`
                  : `아깝다! ${result?.low.h}시쯤이 가장 낮아요(${result?.diff}시간 차이).`}
            </p>
          </div>

          <div
            ref={box}
            className={`relative touch-none select-none ${shown ? "" : "cursor-grab"}`}
            onPointerDown={(e) => {
              (e.target as Element).setPointerCapture?.(e.pointerId);
              dragTo(e.clientX);
            }}
            onPointerMove={(e) => e.buttons && dragTo(e.clientX)}
          >
            <svg viewBox={`0 0 ${W} ${H + 18}`} className="w-full" role="img" aria-label={shown ? `오늘 물 높이 그래프. 가장 낮은 때 ${lows.map((l) => `${l.h}시`).join(", ")}` : "물 높이 그래프(아직 가려져 있어요)"}>
              <defs>
                <linearGradient id="tideSea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#7fd3e6" />
                  <stop offset="1" stopColor="#2d6b89" />
                </linearGradient>
              </defs>
              <rect x={PAD} y={PAD} width={W - PAD * 2} height={H - PAD * 2} rx="8" fill="#eaf6f9" />
              {[0, 6, 12, 18, 23].map((h) => (
                <g key={h}>
                  <line x1={x(h)} y1={PAD} x2={x(h)} y2={H - PAD} stroke="#c9dfe6" strokeDasharray="2 3" />
                  <text x={x(h)} y={H + 10} textAnchor="middle" fontSize="9" fill="#56636a">{h === 23 ? "24시" : `${h}시`}</text>
                </g>
              ))}
              {shown ? (
                <>
                  <polygon points={`${x(s[0].h)},${H - PAD} ${line} ${x(s[s.length - 1].h)},${H - PAD}`} fill="url(#tideSea)" opacity="0.85" />
                  <polyline points={line} fill="none" stroke="#1c4f66" strokeWidth="2.4" strokeLinejoin="round" pathLength={1} strokeDasharray="1" strokeDashoffset="1">
                    <animate attributeName="stroke-dashoffset" from="1" to="0" dur="1.4s" fill="freeze" />
                  </polyline>
                  {lows.map((l) => (
                    <g key={l.h}>
                      <circle cx={x(l.h)} cy={y(l.cm)} r="5" fill="#ffd166" stroke="#1c4f66" strokeWidth="1.6" />
                      <text x={x(l.h)} y={y(l.cm) - 9} textAnchor="middle" fontSize="10" fontWeight="bold" fill="#1c4f66" stroke="#ffffff" strokeWidth="3" paintOrder="stroke">{l.h}시 {Math.round(l.cm)}cm</text>
                    </g>
                  ))}
                </>
              ) : (
                <text x={W / 2} y={H / 2} textAnchor="middle" fontSize="12" fill="#56636a">? 물 높이는 아직 비밀 ?</text>
              )}
              <line x1={x(guess)} y1={PAD} x2={x(guess)} y2={H - PAD} stroke="#c9500c" strokeWidth="2" strokeDasharray="4 3" />
            </svg>
            <div className="pointer-events-none absolute -top-3 -translate-x-1/2 transition-[left] duration-75" style={{ left: `${(x(guess) / W) * 100}%` }}>
              <Mascot size={40} mood="hi" spin={false} />
            </div>
          </div>

          <label className="grid gap-1 text-sm">
            <span>내 예측: <b className="text-lg">{guess}시</b> (끌거나 막대로 골라요)</span>
            <input type="range" min={0} max={23} value={guess} disabled={shown} onChange={(e) => setGuess(Number(e.target.value))} />
          </label>

          <div className="flex flex-wrap gap-2">
            {!shown ? (
              <button type="button" onClick={() => setShown(true)} className="rounded-pill bg-sea px-5 py-2 font-bold text-white">
                정답 그래프 보기
              </button>
            ) : (
              <>
                <button type="button" onClick={() => setShown(false)} className="rounded-pill border border-line px-5 py-2 font-bold">
                  다시 예측하기
                </button>
                <Link href="/try" className="rounded-pill bg-ink px-5 py-2 font-bold text-white">
                  다른 탐구 하기 →
                </Link>
              </>
            )}
          </div>

          {shown && (
            <p className="rounded-[20px] bg-[#e8f3f7] px-3 py-2 text-sm">
              <b className="text-sea">알아 두기 · </b>바닷물은 하루에 두 번쯤 들어왔다 나가요. 달이 바닷물을 끌어당기기 때문이에요. <b>미래 연결 ·</b> 바닷물이 오르내리는 힘으로도 전기를 만들 수 있어요.
            </p>
          )}
          <Source>
            출처: {sea?.source} · {sea?.station} 물 높이 예측표(1시간 간격){data?.demo ? " · 데모(지난 실제 값)" : ""}
          </Source>
        </Panel>
      )}
      {view === "week" && <MoonTideWeek />}
    </main>
  );
}
