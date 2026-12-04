"use client";

// 오늘 밤 제주 하늘: 지금 시각으로 계산한 별 · 별자리 · 달(키 · 새 패키지 없음). 장소 추천 없이 "창밖 · 마당에서".
import { Moon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { KidCard, KidPage, PageHead } from "@/components/kid/KidUI";
import { domeXY } from "@/lib/passes";
import { CONSTELLATIONS, direction, isDark, moonNow, skyStars, tonightAt, visibleConstellations } from "@/lib/nightsky";

const R = 140;
const HOURS = [19, 20, 21, 22, 23];
const fmt = (d: Date) => new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", hour: "numeric", minute: "2-digit" }).format(d);

export default function SkyPage() {
  const [now, setNow] = useState<Date | null>(null);
  const [hour, setHour] = useState<number | null>(null); // null = 지금
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const [pick, setPick] = useState<string | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(t);
  }, []);
  const at = useMemo(() => (now ? (hour == null ? now : tonightAt(now, hour)) : null), [now, hour]);
  const stars = useMemo(() => (at ? skyStars(at) : []), [at]);
  const vis = useMemo(() => (at ? visibleConstellations(at) : []), [at]);
  const moon = at ? moonNow(at) : null;
  const dark = at ? isDark(at) : true;
  const pos = new Map(stars.map((s) => [s.id, s]));
  const visIds = new Set(vis.map((c) => c.id));

  return (
    <KidPage>
      <PageHead icon={Moon} title="오늘 밤 제주 하늘" sub="지금 시각으로 계산한 별자리 지도예요. 창밖이나 마당에서 같은 쪽 하늘을 봐요." say="오늘 밤엔 어떤 별자리가 떠 있을까?" mood="wow" />

      <KidCard className="grid gap-3">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="시각 고르기">
          <button type="button" onClick={() => setHour(null)} aria-pressed={hour == null} className={`rounded-full px-3 py-1.5 text-sm font-bold ${hour == null ? "bg-[#3b4bc8] text-white" : "bg-[#eef0fb]"}`}>
            지금
          </button>
          {HOURS.map((h) => (
            <button key={h} type="button" onClick={() => setHour(h)} aria-pressed={hour === h} className={`rounded-full px-3 py-1.5 text-sm font-bold ${hour === h ? "bg-[#3b4bc8] text-white" : "bg-[#eef0fb]"}`}>
              밤 {h - 12}시
            </button>
          ))}
        </div>
        <p className="text-sm">
          <b>{at ? fmt(at) : "—"}</b> 제주시 하늘 {!dark && <span className="text-[#c0392b]">· 아직 해가 있거나 밝아서 별은 잘 안 보여요(지도는 그 시각 계산이에요)</span>}
        </p>

        <svg viewBox={`${-R - 26} ${-R - 26} ${2 * R + 52} ${2 * R + 52}`} className="mx-auto w-full max-w-md" role="img" aria-label={`제주시 하늘 지도. 떠 있는 별자리: ${vis.map((c) => c.name).join(", ") || "없음"}`}>
          <defs>
            <radialGradient id="nsky" cx="50%" cy="45%" r="55%">
              <stop offset="0%" stopColor="#2b3d7a" />
              <stop offset="100%" stopColor="#0b1026" />
            </radialGradient>
          </defs>
          <circle r={R} fill="url(#nsky)" />
          {[30, 60].map((e) => (
            <circle key={e} r={((90 - e) / 90) * R} fill="none" stroke="#ffffff22" strokeDasharray="3 4" />
          ))}
          {CONSTELLATIONS.filter((c) => visIds.has(c.id)).map((c) =>
            c.lines.map(([a, b]) => {
              const s1 = pos.get(a)!;
              const s2 = pos.get(b)!;
              if (s1.elevation <= 0 || s2.elevation <= 0) return null;
              const p1 = domeXY(s1.elevation, s1.azimuth, R);
              const p2 = domeXY(s2.elevation, s2.azimuth, R);
              const on = pick === c.id;
              return <line key={`${c.id}-${a}-${b}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={on ? "#ffd36b" : "#9fb4ff"} strokeOpacity={on ? 1 : 0.55} strokeWidth={on ? 2 : 1.2} />;
            }),
          )}
          {stars
            .filter((s) => s.elevation > 0)
            .map((s) => {
              const p = domeXY(s.elevation, s.azimuth, R);
              return <circle key={s.id} cx={p.x} cy={p.y} r={Math.max(1.4, 4 - s.mag)} fill="#fff" opacity={s.mag < 1.5 ? 1 : 0.75} />;
            })}
          {vis.map((c) => {
            // 이름표: 떠 있는 별들의 가운데, 가장자리에서는 안쪽으로(잘리지 않게)
            const ps = c.stars.map((id) => pos.get(id)!).filter((s) => s.elevation > 0).map((s) => domeXY(s.elevation, s.azimuth, R));
            const p = { x: ps.reduce((a, q) => a + q.x, 0) / ps.length, y: ps.reduce((a, q) => a + q.y, 0) / ps.length };
            const anchor = p.x > R * 0.35 ? "end" : p.x < -R * 0.35 ? "start" : "middle";
            return (
              <text key={c.id} x={p.x} y={p.y + (p.y < -R * 0.6 ? 16 : -10)} textAnchor={anchor} fontSize="10" fill={pick === c.id ? "#ffd36b" : "#dfe6ff"} fontWeight="bold" paintOrder="stroke" stroke="#0b1026" strokeWidth="3">
                {c.name.split(" · ")[0]}
              </text>
            );
          })}
          {moon && moon.elevation > 0 && (() => {
            const p = domeXY(moon.elevation, moon.azimuth, R);
            return <circle cx={p.x} cy={p.y} r={8} fill="#fff6c8" stroke="#ffe38a" />;
          })()}
          {[
            ["북", 0],
            ["동", 90],
            ["남", 180],
            ["서", 270],
          ].map(([t, az]) => {
            const p = domeXY(-2, az as number, R + 14);
            return (
              <text key={t} x={p.x} y={p.y + 4} textAnchor="middle" fontSize="13" fontWeight="bold" fill="#5a2a10">
                {t}
              </text>
            );
          })}
        </svg>
        <p className="text-sm">
          🌙 달: {moon ? (moon.elevation > 0 ? `${direction(moon.azimuth)} 하늘, 밝은 부분 ${Math.round(moon.fraction * 100)}% (${moon.waxing ? "차오르는 중" : "줄어드는 중"})` : `아직 수평선 아래 (밝은 부분 ${Math.round(moon.fraction * 100)}%)`) : "—"}
        </p>
        <p className="text-xs text-muted">가운데가 머리 위, 가장자리가 수평선이에요. 별 위치는 계산값이라 실제 하늘과 조금 다를 수 있어요. 구름이 있으면 안 보여요.</p>
      </KidCard>

      <KidCard className="grid gap-3">
        <h2 className="font-bold">✨ 지금 떠 있는 별자리 ({vis.length})</h2>
        {vis.length === 0 && <p className="text-sm text-muted">이 시각엔 높이 뜬 별자리가 없어요. 다른 시각을 골라 봐요.</p>}
        <ul className="grid gap-2 sm:grid-cols-2">
          {vis.map((c) => {
            const s = pos.get(c.stars[0])!;
            return (
              <li key={c.id} className="grid gap-1 rounded-2xl bg-[#f4f6ff] p-3">
                <button type="button" onClick={() => setPick(c.id)} className="text-left font-bold">
                  {c.name} <span className="text-xs font-normal text-muted">· {c.season}</span>
                </button>
                <span className="text-sm">{c.hint}</span>
                {shown[c.id] ? (
                  <span className="text-sm font-bold text-[#3b4bc8]">
                    → {direction(s.azimuth)} 하늘, 높이 {Math.round(s.elevation)}° {s.elevation > 60 ? "(거의 머리 위)" : s.elevation < 20 ? "(낮게)" : ""}
                  </span>
                ) : (
                  <button type="button" onClick={() => { setShown((v) => ({ ...v, [c.id]: true })); setPick(c.id); }} className="w-fit rounded-full bg-white px-3 py-1 text-sm font-bold shadow-sm">
                    어느 쪽 하늘일까? 생각하고 눌러 보기
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-muted">미래 연결 · 별을 보고 방향을 찾는 방법은 지금도 인공위성이 자세를 잡을 때 써요(별 추적기).</p>
      </KidCard>
    </KidPage>
  );
}
