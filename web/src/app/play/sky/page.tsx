"use client";

// 오늘 밤 제주 하늘: 지금 시각으로 계산한 별 · 별자리 · 달(키 · 새 패키지 없음). 장소 추천 없이 "창밖 · 마당에서".
import { Moon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import ArtCard from "@/components/ArtCard";
import { KidCard, KidPage, KidTabs, PageHead } from "@/components/kid/KidUI";
import { domeXY } from "@/lib/passes";
import { useNow } from "@/hooks/useNow";
import { CONSTELLATIONS, constellationLiveStatus, constellationMatchesMonth, direction, IAU_CONSTELLATIONS, IAU_COUNTS, IAU_LINES_META, iauLineSegments, isDark, jejuSpecial, kstMonth, moonNow, skyStars, starWatch, tonightAt, visibleConstellations, type JejuConstellation } from "@/lib/nightsky";

const R = 140;
const HOURS = [19, 20, 21, 22, 23];
const fmt = (d: Date) => new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", hour: "numeric", minute: "2-digit" }).format(d);

export default function SkyPage() {
  const [now, setNow] = useState<Date | null>(null);
  const [hour, setHour] = useState<number | null>(null); // null = 지금
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const [pick, setPick] = useState<string | null>(null);
  const [seasonFilter, setSeasonFilter] = useState<"전체" | "봄" | "여름" | "가을" | "겨울" | "연중">("전체");
  const [monthFilter, setMonthFilter] = useState<number | "all">(() => kstMonth(new Date()));
  const [visFilter, setVisFilter] = useState<"all" | "full" | "partial">("all");
  const [selectedIau, setSelectedIau] = useState<JejuConstellation | null>(null);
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
  const live = useNow();
  const watch = live.status === "ready" ? starWatch(live.data.layers.coast) : live.status === "error" ? starWatch(null) : null;
  const special = useMemo(() => (now ? jejuSpecial(now) : null), [now]);
  const pos = new Map(stars.map((s) => [s.id, s]));
  const visIds = new Set(vis.map((c) => c.id));

  return (
    <KidPage>
      <PageHead icon={Moon} title="오늘 밤 제주 하늘" sub="지금 시각으로 계산한 별자리 지도예요. 창밖이나 마당에서 같은 쪽 하늘을 봐요." say="오늘 밤엔 어떤 별자리가 떠 있을까?" mood="wow" />

      <KidTabs
        label="하늘 보기"
        tabs={[
          {
            id: "map",
            emoji: "🗺️",
            label: "하늘 지도",
            panel: (
              <>

      <KidCard className="grid gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="시각 고르기">
          <button type="button" onClick={() => setHour(null)} aria-pressed={hour == null} className={`rounded-full px-2.5 py-1 text-xs font-bold sm:px-3 sm:py-1.5 sm:text-sm ${hour == null ? "bg-[#3b4bc8] text-white" : "bg-[#eef0fb]"}`}>
            지금
          </button>
          {HOURS.map((h) => (
            <button key={h} type="button" onClick={() => setHour(h)} aria-pressed={hour === h} className={`rounded-full px-2.5 py-1 text-xs font-bold sm:px-3 sm:py-1.5 sm:text-sm ${hour === h ? "bg-[#3b4bc8] text-white" : "bg-[#eef0fb]"}`}>
              밤 {h - 12}시
            </button>
          ))}
        </div>
        <p className="text-sm">
          <b>{at ? fmt(at) : "—"}</b> 제주시 하늘 {!dark && <span className="text-[#c0392b]">· 아직 해가 있거나 밝아서 별은 잘 안 보여요(지도는 그 시각 계산이에요)</span>}
        </p>

        <svg viewBox={`${-R - 26} ${-R - 26} ${2 * R + 52} ${2 * R + 52}`} className="mx-auto w-[clamp(170px,28dvh,300px)] max-w-full" role="img" aria-label={`제주시 하늘 지도. 떠 있는 별자리: ${vis.map((c) => c.name).join(", ") || "없음"}`}>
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
          {selectedIau && at && iauLineSegments(selectedIau.abbr, at).map((seg, idx) => {
            const p1 = domeXY(seg.a.elevation, seg.a.azimuth, R);
            const p2 = domeXY(seg.b.elevation, seg.b.azimuth, R);
            return <line key={`iau-${selectedIau.abbr}-${idx}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#ffd36b" strokeWidth={2} strokeOpacity={0.95} />;
          })}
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
        <p className="text-[11px] text-muted">연결선 데이터 출처: {IAU_LINES_META.source} ({IAU_LINES_META.license})</p>
      </KidCard>

              </>
            ),
          },
          {
            id: "cons",
            emoji: "✨",
            label: "별자리",
            panel: (
              <>
      <KidCard className="grid gap-3">
      <div className="grid gap-1 rounded-2xl bg-[#f4f6ff] p-3" aria-label="오늘 밤 별 보기 좋을까?">
        <b>🔭 오늘 밤 별 보기 좋을까?</b>
        <p>{watch ? watch.line : "기상청 하늘 상태를 받는 중이에요…"}</p>
        {watch && <p className="text-xs text-muted">{watch.sub} · 밖에 나갈지는 선생님 · 가족과 정해요.</p>}
      </div>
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
        <p className="text-[11px] text-muted">연결선 데이터 출처: {IAU_LINES_META.source} ({IAU_LINES_META.license})</p>
      </KidCard>

      <KidCard className="grid gap-3">
        <div className="grid items-center gap-3 sm:grid-cols-[180px_minmax(0,1fr)]">
          <ArtCard slot="catalog-play-sky" className="aspect-[8/5] w-full rounded-2xl" />
          <div className="grid gap-1">
            <h2 className="font-bold">📚 제주시에서 볼 수 있는 공식 별자리 ({IAU_COUNTS.observableTotal}/{IAU_COUNTS.iauTotal})</h2>
            <p className="text-xs text-muted">제주시 도심(33.5°N · KST) 이론적 수평선 기준: 전부 {IAU_COUNTS.full} · 일부 {IAU_COUNTS.partial} (지평선 아래 {IAU_COUNTS.none}종 제외)</p>
            <p className="text-xs text-muted">※ 실제 관측은 한라산·건물·도심 불빛(광공해)·구름 상태에 따라 달라져요.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="계절 고르기">
          {([
            ["전체", "전체"],
            ["봄", "봄(3~5월)"],
            ["여름", "여름(6~8월)"],
            ["가을", "가을(9~11월)"],
            ["겨울", "겨울(12~2월)"],
            ["연중", "사계절"],
          ] as const).map(([id, label]) => (
            <button key={id} type="button" onClick={() => setSeasonFilter(id)} aria-pressed={seasonFilter === id} className={`rounded-full px-3 py-1 text-xs font-bold ${seasonFilter === id ? "bg-[#3b4bc8] text-white" : "bg-[#eef0fb] text-ink"}`}>
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1" role="group" aria-label="월 고르기">
          <button type="button" onClick={() => setMonthFilter("all")} aria-pressed={monthFilter === "all"} className={`rounded-full px-2.5 py-1 text-xs font-bold ${monthFilter === "all" ? "bg-[#3b4bc8] text-white" : "bg-[#f4f6ff] text-ink"}`}>
            전체 월
          </button>
          {Array.from({ length: 12 }, (_, idx) => idx + 1).map((m) => (
            <button key={m} type="button" onClick={() => setMonthFilter(m)} aria-pressed={monthFilter === m} className={`rounded-full px-2.5 py-1 text-xs font-bold ${monthFilter === m ? "bg-[#3b4bc8] text-white" : "bg-[#f4f6ff] text-ink"}`}>
              {m}월
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="관측 범위 고르기">
          {([["all", `전체 (${IAU_COUNTS.observableTotal})`], ["full", `전부 관측 (${IAU_COUNTS.full})`], ["partial", `일부 관측 (${IAU_COUNTS.partial})`]] as const).map(([id, label]) => (
            <button key={id} type="button" onClick={() => setVisFilter(id)} aria-pressed={visFilter === id} className={`rounded-full px-3 py-1 text-xs font-bold ${visFilter === id ? "bg-[#5a2a10] text-white" : "bg-[#fff4e2] text-ink"}`}>
              {label}
            </button>
          ))}
        </div>
        {selectedIau && (() => {
          const live = at ? constellationLiveStatus(selectedIau, at) : null;
          return (
            <div className="grid gap-1.5 rounded-2xl border border-[#3b4bc8]/30 bg-[#f4f6ff] p-3.5 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <b>✨ {selectedIau.name} ({selectedIau.abbr} · {selectedIau.en})</b>
                <button type="button" onClick={() => setSelectedIau(null)} className="text-xs font-bold text-[#3b4bc8] underline">닫기</button>
              </div>
              <p className="text-xs text-muted">{selectedIau.summary}</p>
              <p className="text-xs"><b>추천 관측 정보:</b> {selectedIau.season === "연중" ? "사계절" : selectedIau.season} · {selectedIau.bestMonths} · {selectedIau.bestTime} · {selectedIau.direction}</p>
              <p className="text-xs"><b>주요 별:</b> {selectedIau.majorStars.join(", ")}</p>
              {live && (
                <p className="text-xs font-bold text-[#3b4bc8]">
                  지금 시각({fmt(at!)}) 실제 관측: {live.visibleNow ? `${live.direction} · 고도 ${Math.round(live.elevation)}°${live.dark ? "" : " (해가 덜 져 밝음)"}` : "수평선 아래 또는 너무 낮음"}
                </p>
              )}
              <p className="text-[11px] text-muted">이론상 제주시(33.5°N) {selectedIau.visibility === "full" ? "전부" : "일부"} 관측 가능 범위이며, 실제 관측은 광공해·구름·지형 영향을 받아요.</p>
            </div>
          );
        })()}
        <ul className="grid gap-2 sm:grid-cols-2">
          {IAU_CONSTELLATIONS
            .filter((c) => (seasonFilter === "전체" || c.season === seasonFilter) && (monthFilter === "all" || constellationMatchesMonth(c, monthFilter)) && (visFilter === "all" || c.visibility === visFilter))
            .sort((a, b) => Number(b.leadStar.mag <= 2.5) - Number(a.leadStar.mag <= 2.5) || a.leadStar.mag - b.leadStar.mag)
            .map((c) => {
            const live = at ? constellationLiveStatus(c, at) : null;
            const isRep = monthFilter !== "all" && c.leadStar.mag <= 2.5 && c.season !== "연중";
            return (
              <li key={c.id}>
                <button type="button" onClick={() => setSelectedIau(c)} className={`grid w-full gap-1.5 rounded-2xl p-3 text-left text-sm transition hover:bg-[#fff3e6] ${selectedIau?.id === c.id ? "bg-[#fff3e6] ring-2 ring-[#ff8a3d]" : "bg-[#fffaf3]"}`}>
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="flex items-center gap-1.5">
                      <b>{c.name} <span className="text-xs font-normal text-muted">({c.abbr})</span></b>
                      {isRep && <span className="rounded-full bg-[#eef0fb] px-2 py-0.5 text-[10px] font-bold text-[#3b4bc8]">이달 대표</span>}
                    </span>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${c.visibility === "full" ? "bg-[#e8f6e3] text-[#2f6f2b]" : "bg-[#fff4e2] text-[#b45309]"}`}>
                      {c.visibility === "full" ? "전부 관측" : "일부 관측"}
                    </span>
                  </div>
                  <p className="text-xs text-muted">{c.summary}</p>
                  <p className="text-xs"><b>추천:</b> {c.bestMonths} · {c.bestTime} · {c.direction}</p>
                  {live && (
                    <p className={`text-xs font-bold ${live.visibleNow ? "text-[#3b4bc8]" : "text-muted"}`}>
                      {live.visibleNow
                        ? `지금 실제 관측: ${live.direction} · ${Math.round(live.elevation)}°`
                        : "지금 실제 관측: 수평선 아래/낮음"}
                    </p>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        <p className="text-[11px] text-muted">연결선 데이터 출처: {IAU_LINES_META.source} ({IAU_LINES_META.license})</p>
      </KidCard>

              </>
            ),
          },
          ...(special
            ? [
                {
                  id: "jeju",
                  emoji: "🏝️",
                  label: "제주만",
                  panel: (
                    <>
        <KidCard className="grid gap-2" aria-labelledby="jeju-h">
          <h2 id="jeju-h" className="font-bold">🏝️ 제주라서 보여요</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            <li className="grid gap-1 rounded-2xl bg-[#fff4e2] p-3">
              <b>노인성(카노푸스)</b>
              <span className="text-sm">
                가장 높이 떠도 제주 남쪽 <b>{special.canopus.jeju.toFixed(1)}°</b>, 서울은 <b>{special.canopus.seoul.toFixed(1)}°</b>(수평선 아래). 제주가 서울보다 남쪽이라 보여요.
              </span>
              <span className="text-sm text-[#3b4bc8]">
                {special.canopus.best ? `이번 밤엔 ${fmt(special.canopus.best.at)}쯤 남쪽 수평선 바로 위(${special.canopus.best.elevation.toFixed(1)}°)` : "이번 밤엔 어두울 때 뜨지 않아요(봄 · 여름엔 낮에 떠요)"}
              </span>
            </li>
            <li className="grid gap-1 rounded-2xl bg-[#fff4e2] p-3">
              <b>전갈 꼬리 별(샤울라)</b>
              <span className="text-sm">
                가장 높이 뜰 때 제주 <b>{special.shaula.jeju.toFixed(1)}°</b>, 서울 <b>{special.shaula.seoul.toFixed(1)}°</b>. 제주에서는 꼬리까지 더 높이 보여요(여름 밤 남쪽).
              </span>
            </li>
          </ul>
          <p className="text-xs text-muted">위도로 계산한 값이에요(대기 굴절 빼고). 창밖 · 마당에서 남쪽 하늘이 트인 쪽을 봐요.</p>
          <p className="text-[11px] text-muted">연결선 데이터 출처: {IAU_LINES_META.source} ({IAU_LINES_META.license})</p>
      </KidCard>
                    </>
                  ),
                },
              ]
            : []),
        ]}
      />
    </KidPage>
  );
}
