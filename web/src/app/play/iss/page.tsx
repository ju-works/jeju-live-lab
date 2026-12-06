"use client";

// 놀이: 우주 집 잡기. 궤도 요소(TLE)로 제주시 하늘에서 우주정거장이 지나가는 시각을 계산하고,
// 하늘 지도(가운데가 머리 위, 가장자리가 지평선)에 지금 위치와 지나가는 길을 그립니다.
// "연습"은 다음 통과를 빨리 감아 보여 주는 놀이이고, 화면에 연습이라고 적습니다.
import { Satellite } from "lucide-react";
import CrewBubble from "@/components/CrewBubble";
import { InlineIcon, WhereBar } from "@/components/kid/KidUI";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import CanopusCard from "@/components/CanopusCard";
import IssGlobe from "@/components/IssGlobe";
import IssTonightCard from "@/components/IssTonightCard";
import { demoReason } from "@/components/DemoBanner";
import { Tabs } from "@/components/ui/Kit";
import CrewAvatar from "@/components/CrewAvatar";
import { useNow } from "@/hooks/useNow";
import { useTle } from "@/hooks/useTle";
import { CANOPUS, starAltAz } from "@/lib/canopus";
import { OBSERVER, domeXY, findPasses, kstClock, kstDay, passPath, satrecOf, skyPoint, type Pass, type SkyPoint } from "@/lib/passes";
import { compassName } from "@/lib/scene";
import { logPlay, markDone } from "@/lib/progress";

const R = 130;

/** 늘 같은 자리에 찍히는 별(새로 고쳐도 그대로). 진짜 별자리가 아니라 꾸밈 그림이에요. */
function makeStars(n: number) {
  let seed = 20261203;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: n }, (_, i) => {
    const d = Math.sqrt(rnd()) * (R - 14);
    const a = rnd() * Math.PI * 2;
    return { x: d * Math.cos(a), y: d * Math.sin(a), r: rnd() < 0.12 ? 1.6 : 0.5 + rnd() * 0.8, tw: i % 7 === 0, delay: rnd() * 3 };
  });
}
const STARS = makeStars(140);

/** 하늘 가장자리(지평선) 풍경: 남쪽 한라산, 북쪽 바다, 옆쪽 마을 불빛. 높이는 잘 보이게 키운 그림이에요. */
function ringShape(profile: (az: number) => number, from: number, to: number) {
  const top: string[] = [];
  const bottom: string[] = [];
  for (let az = from; az <= to; az += 3) {
    const p = domeXY(profile(az) * 2.4, az, R);
    const b = domeXY(0, az, R);
    top.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
    bottom.unshift(`${b.x.toFixed(1)},${b.y.toFixed(1)}`);
  }
  return [...top, ...bottom].join(" ");
}
const HALLA = ringShape((az) => 6.5 * Math.exp(-(((az - 182) / 34) ** 2)) + 1.6 + 0.7 * Math.sin(az / 7), 96, 268);
const SEA = ringShape(() => 1.6, -70, 70);
const TOWN = [70, 78, 84, 92, 100, 262, 270, 278, 286, 294].map((az, i) => ({ ...domeXY(1.2 + (i % 3) * 0.5, az, R), k: az }));

function IssIcon({ lit }: { lit: boolean }) {
  const c = lit ? "#ffffff" : "#8892b0";
  return (
    <g>
      <rect x="-14" y="-4" width="9" height="8" rx="1" fill={lit ? "#8fb4ff" : "#4a5680"} stroke={c} strokeWidth="0.8" />
      <rect x="5" y="-4" width="9" height="8" rx="1" fill={lit ? "#8fb4ff" : "#4a5680"} stroke={c} strokeWidth="0.8" />
      <line x1="-5" y1="0" x2="5" y2="0" stroke={c} strokeWidth="1.4" />
      <rect x="-3" y="-2.6" width="6" height="5.2" rx="2" fill={lit ? "#ffe08a" : "#8892b0"} />
    </g>
  );
}

function SkyDome({ path, dot, dotLabel, onCatch, caught, star }: { path: SkyPoint[]; dot: SkyPoint | null; dotLabel: string; onCatch?: () => void; caught: boolean; star?: { elevation: number; azimuth: number } }) {
  const cn = star && star.elevation > 0 ? domeXY(star.elevation, star.azimuth, R) : null;
  const pos = dot && dot.elevation > 0 ? domeXY(dot.elevation, dot.azimuth, R) : null;
  const up = path.filter((p) => p.elevation > 0).map((p) => domeXY(p.elevation, p.azimuth, R));
  return (
    <svg viewBox={`${-R - 24} ${-R - 24} ${2 * R + 48} ${2 * R + 48}`} className="mx-auto aspect-square w-full max-w-[440px]" role="img" aria-label={`제주시 하늘 지도. ${dotLabel}`}>
      <defs>
        <radialGradient id="night" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#2b3d7a" />
          <stop offset="70%" stopColor="#17204a" />
          <stop offset="100%" stopColor="#0b1026" />
        </radialGradient>
        <radialGradient id="horizonGlow" cx="50%" cy="50%" r="50%">
          <stop offset="80%" stopColor="#ffb38a" stopOpacity="0" />
          <stop offset="100%" stopColor="#ffb38a" stopOpacity="0.28" />
        </radialGradient>
        <linearGradient id="milky" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#b9a4ff" stopOpacity="0" />
          <stop offset="50%" stopColor="#c9bbff" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#8fe0e8" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="issGlow">
          <stop offset="0%" stopColor="#fff7c2" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#fff7c2" stopOpacity="0" />
        </radialGradient>
        <filter id="soft6"><feGaussianBlur stdDeviation="6" /></filter>
        <clipPath id="dome"><circle r={R} /></clipPath>
      </defs>
      <circle r={R + 6} fill="#0b1026" opacity="0.35" />
      <g clipPath="url(#dome)">
        <circle r={R} fill="url(#night)" />
        <ellipse rx={R * 1.1} ry={R * 0.22} fill="url(#milky)" filter="url(#soft6)" transform="rotate(-32)" />
        {STARS.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={s.r > 1.2 ? 0.95 : 0.6}>
            {s.tw && <animate attributeName="opacity" values="0.9;0.25;0.9" dur="2.6s" begin={`${s.delay}s`} repeatCount="indefinite" />}
          </circle>
        ))}
        {[30, 60].map((e) => (
          <circle key={e} r={((90 - e) / 90) * R} fill="none" stroke="#ffffff22" strokeDasharray="3 4" />
        ))}
        <line x1={-R} y1={0} x2={R} y2={0} stroke="#ffffff10" />
        <line x1={0} y1={-R} x2={0} y2={R} stroke="#ffffff10" />
        <circle r={R} fill="url(#horizonGlow)" />
        <polygon points={SEA} fill="#1f5f8a" opacity="0.85" />
        <polygon points={HALLA} fill="#2f4a5e" stroke="#9fd0b0" strokeWidth="1.4" strokeOpacity="0.7" />
        {TOWN.map((t) => (
          <circle key={t.k} cx={t.x} cy={t.y} r="1.4" fill="#ffd27a">
            <animate attributeName="opacity" values="1;0.5;1" dur={`${2 + (t.k % 5) * 0.4}s`} repeatCount="indefinite" />
          </circle>
        ))}
      </g>
      <circle r={R} fill="none" stroke="#ffffff30" strokeWidth="1.5" />
      {cn && (
        <Link href="/jeju/canopus" aria-label="노인성: 지금 남쪽 수평선 바로 위, 제주시에서는 한라산 뒤에 숨어 있어요">
          <circle cx={cn.x} cy={cn.y} r="4" fill="#ffe7c2" fillOpacity="0.5" stroke="#ffb38a" strokeDasharray="2 2" />
          <text x={cn.x} y={cn.y - 8} textAnchor="middle" fontSize="8" fill="#ffd9b8">노인성(산 뒤)</text>
        </Link>
      )}
      {[
        ["북", 0, -R - 12],
        ["동", R + 12, 0],
        ["남", 0, R + 12],
        ["서", -R - 12, 0],
      ].map(([t, x, y]) => (
        <text key={t as string} x={x as number} y={y as number} textAnchor="middle" dominantBaseline="middle" fontSize="13" fill="currentColor" fontWeight="bold">
          {t}
        </text>
      ))}
      <text x={0} y={4} textAnchor="middle" fontSize="9" fill="#ffffff66">머리 위</text>
      <text x={0} y={R - 20} textAnchor="middle" fontSize="8" fill="#ffffff88">한라산</text>
      <text x={0} y={-R + 14} textAnchor="middle" fontSize="8" fill="#ffffff88">바다</text>
      {up.length > 1 && (
        <>
          <polyline points={up.map((q) => `${q.x},${q.y}`).join(" ")} fill="none" stroke="#ffd166" strokeWidth="6" opacity="0.18" strokeLinecap="round" />
          <polyline points={up.map((q) => `${q.x},${q.y}`).join(" ")} fill="none" stroke="#ffd166" strokeWidth="2" strokeDasharray="5 5" opacity="0.9" strokeLinecap="round" />
        </>
      )}
      {pos && (
        <g transform={`translate(${pos.x} ${pos.y})`}>
          <circle r="22" fill="url(#issGlow)" opacity={dot?.sunlit ? 0.9 : 0.25}>
            <animate attributeName="r" values="18;24;18" dur="1.6s" repeatCount="indefinite" />
          </circle>
          {caught && (
            <g>
              {Array.from({ length: 8 }, (_, k) => (
                <line key={k} x1="0" y1="-14" x2="0" y2="-26" stroke="#7bd88f" strokeWidth="2.4" strokeLinecap="round" transform={`rotate(${k * 45})`}>
                  <animate attributeName="opacity" values="1;0" dur="0.9s" fill="freeze" />
                </line>
              ))}
            </g>
          )}
          <IssIcon lit={!!dot?.sunlit} />
          {onCatch && (
            <circle r="24" fill="transparent" className="cursor-pointer" onClick={onCatch} role="button" aria-label="우주 집 잡기" tabIndex={0} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onCatch()} />
          )}
        </g>
      )}
    </svg>
  );
}

export default function IssGamePage() {
  useEffect(() => {
    markDone("play", "iss"); // 놀이 화면을 열면 도장(이 기기에만)
  }, []);
  const tleState = useTle();
  const now = useNow();
  const weather = now.status === "ready" ? now.data : null;
  const tle = tleState.status === "ready" ? tleState.tle : null;
  const demo = tleState.status === "ready" && tleState.demo;

  // 데모일 때는 데모 데이터의 시각(2026-12-01 10:00)에서 시계를 시작해, 궤도 요소와 같은 날로 계산합니다.
  const [startedAt] = useState(() => Date.now());
  const [tick, setTick] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const demoBase = weather?.demo ? new Date(weather.updated_at).getTime() : new Date("2026-12-01T10:00:00+09:00").getTime();
  const clock = useMemo(() => new Date(demo ? demoBase + (tick - startedAt) : tick), [demo, demoBase, tick, startedAt]);

  const satrec = useMemo(() => (tle ? satrecOf(tle) : null), [tle]);
  const here = satrec ? skyPoint(satrec, clock) : null;

  // 통과 목록은 10분마다 다시 계산(시계가 1초마다 바뀌어도 매번 계산하지 않게).
  const slot = Math.floor(clock.getTime() / 600000);
  const passes = useMemo(() => (tle ? findPasses(tle, new Date(slot * 600000 - 15 * 60000), 48).filter((p) => p.maxElevation >= 10) : []), [tle, slot]);
  const upcoming = passes.filter((p) => p.end.getTime() > clock.getTime());
  const nextVisible = upcoming.find((p) => p.visible) ?? null;

  // 연습(빨리 감기): 다음 보이는 통과(없으면 다음 통과)를 약 20초에 보여 줍니다.
  const practicePass: Pass | null = nextVisible ?? upcoming[0] ?? null;
  const [practice, setPractice] = useState<{ startedAt: number; path: SkyPoint[] } | null>(null);
  const practicePath = practice?.path ?? [];
  const [caught, setCaught] = useState(0);
  const [saved, setSaved] = useState(false);
  const [flash, setFlash] = useState(false);
  const practiceIndex = practice ? Math.floor(((tick - practice.startedAt) / 20000) * practicePath.length) : -1;
  const practiceDot = practice && practiceIndex < practicePath.length ? practicePath[Math.max(0, practiceIndex)] : null;
  useEffect(() => {
    if (practice && practiceIndex >= practicePath.length) {
      const t = setTimeout(() => setPractice(null), 0);
      return () => clearTimeout(t);
    }
  }, [practice, practiceIndex, practicePath.length]);

  const liveAbove = here != null && here.elevation > 0;
  const catchIt = () => {
    setCaught((c) => c + 1);
    setFlash(true);
    setTimeout(() => setFlash(false), 900);
  };
  const [tab, setTab] = useState<"catch" | "tonight" | "globe" | "canopus" | "list">("catch");
  const dot = practice ? practiceDot : here;
  const cloudy = weather?.layers.coast?.sky_code === 4;

  return (
    <main className="mx-auto grid max-w-5xl gap-2.5 px-4 py-3 sm:gap-3 sm:py-4">
      <WhereBar trail={[{ label: "제주 놀이터", href: "/play" }, { label: "우주 집 잡기", icon: Satellite }]} />
      <header className="flex items-center gap-3 overflow-hidden rounded-card bg-gradient-to-r from-[#1a2350] to-[#3b3f86] p-3 text-white shadow-sm sm:gap-4 sm:p-4">
        <img src="/play/iss.svg" alt="" className="hidden w-24 shrink-0 rounded-2xl sm:block md:w-36" />
        <div className="min-w-0">
        <h1 className="text-xl font-extrabold sm:text-2xl"><InlineIcon icon={Satellite} size={24} />우주 집 잡기</h1>
        <p className="line-clamp-1 text-xs opacity-90 sm:line-clamp-none sm:text-sm">유아 ~ 고학년 · 5분 · 사람이 사는 우주 집(국제우주정거장)이 제주 하늘을 지나가는 시각을 알아봐요.</p>
        </div>
      </header>
        <CrewBubble id="banjjak" lines={["슝~ 우주 집이 지나가요!", "하늘에서 찾아서 콕 잡아 봐!"]} />
      {demo && (
        <details role="status" className="rounded-card border border-energy/40 bg-energy/10 px-3 py-2 text-sm">
          <summary className="cursor-pointer">
            <b>데모 화면이에요</b> · 2026-12-01 궤도 자료로 계산 (지금 값 아님) <span className="text-xs underline">이유 보기</span>
          </summary>
          <p className="pt-1 text-xs text-muted">그날 시각({kstDay(clock)} {kstClock(clock)})을 기준으로 계산하고 있어요. {demoReason()}</p>
        </details>
      )}

      {tleState.status === "loading" && <p className="text-sm text-muted">궤도 자료를 불러오는 중이에요...</p>}
      {tleState.status === "error" && <p className="text-sm text-muted">궤도 자료를 받지 못했어요.</p>}

      {tle && (
        <div className="mx-auto grid w-full max-w-5xl gap-3 rounded-card bg-white p-2 sm:p-3">
          <div className="[&_[role=tablist]]:grid [&_[role=tablist]]:grid-cols-5 [&_[role=tablist]]:overflow-visible [&_[role=tab]]:min-w-0 [&_[role=tab]]:whitespace-nowrap [&_[role=tab]]:px-1 [&_[role=tab]]:text-center [&_[role=tab]]:text-[11px] sm:[&_[role=tab]]:text-sm">
          <Tabs
            value={tab}
            onChange={setTab}
            items={[
              { id: "catch", label: "하늘 지도" },
              { id: "tonight", label: "오늘 밤 보기" },
              { id: "globe", label: "지구본 퀴즈" },
              { id: "canopus", label: "노인성" },
              { id: "list", label: "지나가는 때" },
            ]}
          />
          </div>
          {tab === "catch" && (
          <section className="grid content-center gap-4 rounded-card bg-gradient-to-b from-[#101a43] to-[#08152c] p-4 text-white shadow-lg md:grid-cols-[minmax(0,1.15fr)_minmax(260px,.85fr)] md:p-5">
            <div className="grid min-w-0 gap-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold sm:text-base">{practice ? "연습 · 빨리 감기" : "지금 제주시 하늘"}</h2>
                <p className="font-mono text-xs opacity-80 sm:text-sm">
                  {practice && practiceDot ? `${kstClock(practiceDot.at)} (연습)` : `${kstClock(clock)}`}
                </p>
              </div>
              <SkyDome
                path={practice ? practicePath : []}
                dot={dot}
                dotLabel={dot && dot.elevation > 0 ? `우주 집이 ${compassName(dot.azimuth)}쪽 하늘 ${Math.round(dot.elevation)}도에 있어요` : "우주 집은 지평선 아래에 있어요"}
                onCatch={catchIt}
                caught={flash}
                star={starAltAz(CANOPUS, OBSERVER.lat, OBSERVER.lng, clock)}
              />
            </div>
            <div className="grid content-center gap-2.5">
              <div className="grid grid-cols-2 gap-2 rounded-2xl border border-white/20 bg-white/5 p-3 text-sm">
                <div><p className="text-xs opacity-70">현재 관측</p><b>{here && liveAbove ? `${compassName(here.azimuth)}쪽 하늘 · 고도 ${Math.round(here.elevation)}°` : here ? `지평선 아래 · 고도 ${Math.round(here.elevation)}°` : "자료를 불러오는 중"}</b></div>
                <div><p className="text-xs opacity-70">우주 집 상태</p><b>{here ? here.sunlit ? "햇빛을 받아 보여요" : "지구 그림자 속" : "관측 자료 대기 중"}</b></div>
                <div className="col-span-2 border-t border-white/15 pt-2"><p className="text-xs opacity-70">다음 통과 예측</p><b>{nextVisible ? `${kstClock(nextVisible.start)}부터 관측 가능` : practicePass ? `${kstClock(practicePass.start)} 통과 예정 · 관측 가능 여부 미확인` : "예측 자료가 없어요"}</b></div>
              </div>
              <div className="flex items-center justify-center gap-2 md:justify-start">
              <CrewAvatar id="cosmos" size={48} className={flash ? "animate-bounce" : ""} />
              <p className="text-center text-base font-bold sm:text-lg md:text-left" aria-live="polite">
                {flash
                  ? "잡았다! 🎉"
                  : practice
                    ? "움직이는 점을 눌러서 우주 집을 잡아요!"
                    : liveAbove
                      ? `지금 ${compassName(here.azimuth)}쪽 하늘에 있어요! ${here.sunlit ? "" : "(지구 그림자 속이라 안 보여요)"}`
                      : "지금은 지평선 아래에 있어요"}
              </p>
              </div>
              {!practice && here && !liveAbove && (
                <p className="text-center text-xs opacity-80 sm:text-sm md:text-left">
                  지구 반대편 쪽, 높이 약 {Math.round(here.altitudeKm)}km를 날고 있어요.
                </p>
              )}
              <div className="flex flex-wrap justify-center gap-2 md:justify-start">
                {practice ? (
                  <button type="button" onClick={() => setPractice(null)} className="rounded-pill border border-white/40 px-4 py-1.5 text-sm">
                    연습 그만하기
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => tle && practicePass && setPractice({ startedAt: tick, path: passPath(tle, practicePass) })}
                    disabled={!practicePass}
                    className="rounded-pill bg-white px-4 py-1.5 text-sm font-bold text-ink disabled:opacity-50"
                  >
                    ▶ 다음 통과 빨리 감기로 연습하기
                  </button>
                )}
              </div>
              {caught > 0 && (
                <div className="grid justify-items-center gap-2 md:justify-items-start">
                  <p className="pop-yes text-center text-lg font-bold">오늘 잡은 우주 집: {caught}번</p>
                  <button
                    type="button"
                    onClick={() => {
                      logPlay("iss", `우주 집 ${caught}번 잡기${practice ? " (연습)" : ""}`);
                      setSaved(true);
                    }}
                    className="squishy min-h-11 rounded-full bg-[#ff8a3d] px-5 text-sm font-bold text-white"
                  >
                    {saved ? "탐구 노트에 적었어요!" : "탐구 노트에 적기"}
                  </button>
                </div>
              )}
              <p className="text-center text-xs opacity-70 md:text-left">하늘 지도: 가운데가 머리 위, 가장자리가 지평선, 위쪽이 북쪽이에요. 노란 점선은 지나가는 길이에요.</p>
            </div>
          </section>
          )}

          <section className="grid content-start gap-3 [&>div]:rounded-card [&>div]:border [&>div]:border-line [&>div]:bg-white">
            {tab === "tonight" && (
              <>
                <IssTonightCard pass={nextVisible} clock={clock} cloudy={cloudy} />
                {nextVisible && (
                  <Link href="/play/iss/card" className="justify-self-start rounded-pill bg-basalt px-5 py-2 text-sm font-bold text-white">
                    가족과 함께 창밖 보기 카드 인쇄 →
                  </Link>
                )}
              </>
            )}
            {tab === "globe" && satrec && <IssGlobe satrec={satrec} clock={clock} />}
            {tab === "canopus" && <CanopusCard clock={clock} />}
            {tab === "list" && (
            <>
            <div className="rounded-card border border-line bg-surface p-4">
              <h2 className="font-bold">앞으로 이틀 동안 지나가는 때 (10도보다 높이)</h2>
              <p className="text-xs text-muted">&ldquo;안 보여요&rdquo;는 하늘이 밝은 낮·초저녁이거나, 우주 집이 지구 그림자 속에 있을 때예요.</p>
              <ul className="grid gap-1 pt-2 text-sm">
                {upcoming.slice(0, 8).map((p) => (
                  <li key={p.start.toISOString()} className={`flex flex-wrap items-baseline justify-between gap-2 rounded-lg px-2 py-1 ${p.visible ? "bg-space/10 font-bold" : ""}`}>
                    <span className="font-mono tabular-nums">
                      {kstDay(p.start)} {kstClock(p.start)}~{kstClock(p.end)}
                    </span>
                    <span>
                      {p.startDir} → {p.endDir} · 최고 {Math.round(p.maxElevation)}°
                    </span>
                    <span className={p.visible ? "text-space" : "text-muted"}>{p.visible ? "볼 수 있어요" : "안 보여요"}</span>
                  </li>
                ))}
                {upcoming.length === 0 && <li className="text-muted">계산된 통과가 없어요.</li>}
              </ul>
            </div>

            <div className="rounded-card border border-line bg-surface p-4 text-sm">
              <h2 className="font-bold">우주 집은 이렇게 보여요</h2>
              <ul className="list-disc pl-5">
                <li>밝은 별 하나가 깜빡이지 않고 몇 분 동안 하늘을 천천히 가로질러요.</li>
                <li>비행기는 빨갛고 하얀 불빛이 깜빡여요. 깜빡이지 않으면 우주 집일 수 있어요!</li>
                <li>스스로 빛나는 게 아니라 햇빛을 받아 반짝여요. 그래서 하늘은 어둡고 우주 집에는 햇빛이 닿는 저녁·새벽에 보여요.</li>
              </ul>
            </div>

            <p className="text-xs text-muted">
              궤도 자료: {tle.source ?? "Where the ISS at"}{tle.epoch ? ` · 기준 시각 ${tle.epoch.slice(0, 16).replace("T", " ")} (세계 표준시)` : ""}. 궤도 계산: satellite.js(SGP4). 보는 곳: 제주시.
              궤도 자료가 며칠 지나면 시각이 몇 분 어긋날 수 있어요. &ldquo;볼 수 있어요&rdquo;는 하늘이 어둡고(해가 지평선 아래 6도보다 낮음) 우주 집이 햇빛을 받으며 10도보다 높이 뜰 때예요. 구름은 계산하지 않아요.
            </p>
            </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
