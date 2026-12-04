"use client";

// 자연 건강 실험실(바이오 보조): 준비물 없이 화면 안에서, 지금 실시간 값으로만. 제품 · 상표 이름 없음, 숙제 아님.
import { FlaskConical } from "lucide-react";
import { useEffect, useState } from "react";
import { KidCard, KidPage, PageHead } from "@/components/kid/KidUI";
import { useNow } from "@/hooks/useNow";
import { DRY_LABEL, DRY_SECONDS, GROW_LABEL, GROW_SIZE, peelDry, plantGrow, shadow, type DrySpeed, type GrowSpeed } from "@/lib/bio";

const CHOICES: { key: DrySpeed; text: string }[] = [
  { key: "fast", text: "빨리 마를 것 같아" },
  { key: "mid", text: "보통일 것 같아" },
  { key: "slow", text: "천천히 마를 것 같아" },
];

function PeelLab() {
  const now = useNow();
  const dry = now.status === "ready" ? peelDry(now.data.layers.coast) : null;
  const [pick, setPick] = useState<DrySpeed | null>(null);
  const [run, setRun] = useState(false);
  const [done, setDone] = useState(false);
  const secs = dry ? DRY_SECONDS[dry.speed] : 0;
  useEffect(() => {
    if (!run) return;
    const t = setTimeout(() => setDone(true), secs * 1000);
    return () => clearTimeout(t);
  }, [run, secs]);
  return (
    <KidCard className="grid gap-3">
      <h2 className="text-lg font-bold">🍊 귤 껍질 말리기</h2>
      {now.status !== "ready" ? (
        <p>{now.status === "loading" ? "지금 제주 값을 받는 중이에요…" : "값을 받지 못했어요 —"}</p>
      ) : !dry ? (
        <p>지금 습도 · 기온 값이 없어서 실험할 수 없어요 —</p>
      ) : (
        <>
          <p>🤔 오늘 귤 껍질을 창가에 두면 어떻게 마를까? <span className="text-sm text-muted">({dry.why})</span></p>
          <div className="flex flex-wrap gap-2">
            {CHOICES.map((c) => (
              <button key={c.key} type="button" disabled={run} onClick={() => setPick(c.key)} aria-pressed={pick === c.key} className={`squishy rounded-2xl border-2 px-3 py-2 font-bold ${pick === c.key ? "border-[#ff8a3d] bg-[#fff4e2]" : "border-transparent bg-[#f7f9fa]"}`}>
                {c.text}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-4">
            <span className="text-6xl transition-all" style={{ filter: run ? "saturate(0.35) brightness(0.85)" : "none", transform: run ? "scale(0.8) rotate(-12deg)" : "none", transitionDuration: `${secs}s` }} aria-hidden="true">
              🍊
            </span>
            {!run ? (
              <button type="button" disabled={!pick} onClick={() => setRun(true)} className="rounded-full bg-[#ff8a3d] px-5 py-2 font-bold text-white disabled:opacity-40">
                ⏩ 하루 빨리 감기
              </button>
            ) : !done ? (
              <p className="animate-pulse">말리는 중… (화면 속 빠르기 {secs}초)</p>
            ) : (
              <p className="rise-in text-lg font-bold" role="status">
                오늘은 <b>{DRY_LABEL[dry.speed]}</b>! {pick === dry.speed ? "🎯 예측이 맞았어!" : "😮 생각과 달랐지?"}
              </p>
            )}
          </div>
          {done && <p className="text-sm">왜 그럴까? 공기가 축축하면(습도가 높으면) 물이 공기로 잘 날아가지 못해서 천천히 말라요. 이름 붙이기: <b>증발</b>.</p>}
          <p className="text-xs text-muted">화면 속 빠르기는 오늘 습도 · 기온 · 비로 나눈 어림이에요(실제 걸리는 시간이 아니에요).</p>
          <p className="text-xs text-muted">미래 연결 · 귤 껍질 같은 자연 재료에서 몸에 좋은 물질을 찾는 연구를 해요.</p>
          <p className="text-[11px] text-[#9aa5ab]">🍊 기회가 되면 진짜 귤 껍질로도 해 봐요. 손끝 향이 오래 남아요!</p>
        </>
      )}
    </KidCard>
  );
}

function ShadowLab() {
  const [at, setAt] = useState<Date | null>(null);
  const [pick, setPick] = useState<"long" | "short" | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAt(new Date());
  }, []);
  const s = at ? shadow(at) : null;
  const truth = s?.ratio == null ? null : s.ratio > 1 ? "long" : "short";
  return (
    <KidCard className="grid gap-3">
      <h2 className="text-lg font-bold">☀️ 햇빛 그림자 탐정</h2>
      {!s ? null : s.ratio == null ? (
        <p>지금은 해가 낮거나 져서 그림자 실험을 할 수 없어요. 낮에 다시 와요!</p>
      ) : (
        <>
          <p>🤔 지금 밖에 서면, 내 그림자는 내 키보다 길까 짧을까?</p>
          <div className="flex flex-wrap gap-2">
            {(["long", "short"] as const).map((k) => (
              <button key={k} type="button" onClick={() => setPick(k)} aria-pressed={pick === k} className={`squishy rounded-2xl border-2 px-3 py-2 font-bold ${pick === k ? "border-[#ff8a3d] bg-[#fff4e2]" : "border-transparent bg-[#f7f9fa]"}`}>
                {k === "long" ? "키보다 길 것 같아" : "키보다 짧을 것 같아"}
              </button>
            ))}
          </div>
          {pick && (
            <div className="rise-in grid gap-2" role="status">
              <svg viewBox="0 0 220 90" className="w-full max-w-sm" aria-label={`그림자는 키의 ${s.ratio.toFixed(1)}배`}>
                <line x1="10" y1="80" x2="210" y2="80" stroke="#c9a57a" strokeWidth="3" />
                <rect x="20" y="40" width="6" height="40" fill="#5a2a10" rx="3" />
                <circle cx="23" cy="34" r="7" fill="#5a2a10" />
                <rect x="26" y="78" width={Math.min(180, 47 * s.ratio)} height="5" fill="#2b2b2b" opacity="0.35" rx="2" />
              </svg>
              <p className="text-lg font-bold">
                지금 해 높이 {s.elevation.toFixed(0)}° → 그림자는 키의 약 <b>{s.ratio.toFixed(1)}배</b>! {pick === truth ? "🎯 맞았어!" : "😮 달랐지?"}
              </p>
              <p className="text-sm">해가 낮을수록 그림자가 길어져요. 겨울 제주는 한낮에도 해가 낮아서 그림자가 길어요. 햇빛을 받으면 우리 몸은 뼈에 필요한 비타민 D를 만들어요.</p>
            </div>
          )}
          <p className="text-xs text-muted">해 높이는 지금 시각으로 계산한 값이에요(구름은 빼고).</p>
          <p className="text-xs text-muted">미래 연결 · 햇빛과 몸의 관계를 연구하는 과학자도 있어요.</p>
          <p className="text-[11px] text-[#9aa5ab]">☀️ 해 있는 날 진짜 그림자를 발로 재 보면 더 재미있어요.</p>
        </>
      )}
    </KidCard>
  );
}

const GROW_CHOICES: { key: GrowSpeed; text: string }[] = [
  { key: "fast", text: "쑥쑥 자랄 것 같아" },
  { key: "mid", text: "조금씩 자랄 것 같아" },
  { key: "slow", text: "거의 안 자랄 것 같아" },
];

function PlantLab() {
  const now = useNow();
  const [elevation, setElevation] = useState<number | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setElevation(shadow(new Date()).elevation);
  }, []);
  const grow = now.status === "ready" && elevation != null ? plantGrow(now.data.layers.coast, elevation) : null;
  const [pick, setPick] = useState<GrowSpeed | null>(null);
  const [run, setRun] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!run) return;
    const t = setTimeout(() => setDone(true), 4000);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <KidCard className="grid gap-3">
      <h2 className="text-lg font-bold">🌱 가상 화분</h2>
      {now.status !== "ready" ? (
        <p>{now.status === "loading" ? "지금 제주 값을 받는 중이에요…" : "값을 받지 못했어요 —"}</p>
      ) : !grow ? (
        <p>지금 기온 값이 없어서 화분을 키울 수 없어요 —</p>
      ) : (
        <>
          <p>🤔 오늘 날씨에 새싹을 화분에 심으면 어떻게 자랄까? <span className="text-sm text-muted">({grow.why})</span></p>
          <div className="flex flex-wrap gap-2">
            {GROW_CHOICES.map((c) => (
              <button key={c.key} type="button" disabled={run} onClick={() => setPick(c.key)} aria-pressed={pick === c.key} className={`squishy rounded-2xl border-2 px-3 py-2 font-bold ${pick === c.key ? "border-[#3f8a3a] bg-[#e8f6e3]" : "border-transparent bg-[#f7f9fa]"}`}>
                {c.text}
              </button>
            ))}
          </div>
          <div className="flex h-28 items-end gap-4">
            <span className="inline-block origin-bottom text-6xl transition-transform ease-out" style={{ transform: `scale(${run ? 0.5 + GROW_SIZE[grow.speed] * 0.9 : 0.5})`, transitionDuration: "4s" }} aria-hidden="true">
              🌱
            </span>
            {!run ? (
              <button type="button" disabled={!pick} onClick={() => setRun(true)} className="rounded-full bg-[#3f8a3a] px-5 py-2 font-bold text-white disabled:opacity-40">
                ⏩ 하루 빨리 감기
              </button>
            ) : !done ? (
              <p className="animate-pulse">자라는 중…</p>
            ) : (
              <p className="rise-in text-lg font-bold" role="status">
                오늘은 <b>{GROW_LABEL[grow.speed]}</b>! {pick === grow.speed ? "🎯 예측이 맞았어!" : "😮 생각과 달랐지?"}
              </p>
            )}
          </div>
          {done && <p className="text-sm">왜 그럴까? 식물은 햇빛을 받아 스스로 양분을 만들어요. 해가 없거나 너무 춥거나 더우면 잘 못 만들어서 천천히 자라요. 이름 붙이기: <b>광합성</b>.</p>}
          <p className="text-xs text-muted">새싹 크기는 오늘 기온 · 해 높이로 나눈 어림이에요(실제 키가 아니에요). 해 높이는 지금 시각으로 계산한 값이고 구름은 뺐어요.</p>
          <p className="text-xs text-muted">미래 연결 · 식물이 잘 자라는 조건을 찾는 연구로 건강한 먹거리를 만들어요.</p>
        </>
      )}
    </KidCard>
  );
}

const LABS = [
  { id: "peel", emoji: "🍊", label: "귤 껍질", Lab: PeelLab },
  { id: "shadow", emoji: "☀️", label: "그림자", Lab: ShadowLab },
  { id: "plant", emoji: "🌱", label: "화분", Lab: PlantLab },
] as const;

export default function BioPage() {
  const [tab, setTab] = useState(0);
  return (
    <KidPage>
      <PageHead icon={FlaskConical} title="자연 건강 실험실" sub="준비물 없이 화면에서, 오늘 제주 날씨로 해 보는 자연 과학 실험이에요." say="오늘 날씨로 실험해 볼까?" mood="wow" />
      {/* 탭: 실험 하나만 보여 줘요(스크롤 없이). 다른 탭으로 가도 하던 실험은 그대로 남아요. */}
      <div role="tablist" aria-label="실험 고르기" className="grid grid-cols-3 gap-1 rounded-full bg-white p-1 shadow-sm">
        {LABS.map((l, i) => (
          <button key={l.id} type="button" role="tab" aria-selected={tab === i} onClick={() => setTab(i)} className={`flex min-h-11 items-center justify-center gap-1 rounded-full px-1 py-2 text-sm font-bold ${tab === i ? "bg-[#ff8a3d] text-white" : "text-muted"}`}>
            <span aria-hidden="true">{l.emoji}</span> {l.label}
          </button>
        ))}
      </div>
      {LABS.map((l, i) => (
        <div key={l.id} role="tabpanel" aria-label={l.label} hidden={tab !== i} className={tab === i ? "swap-in" : ""}>
          <l.Lab />
        </div>
      ))}
    </KidPage>
  );
}
