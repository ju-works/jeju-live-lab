"use client";

// 지구본 위 우주 집: 지금 위치(가운데) · 앞으로 90분 길 · 제주 · "지금 어느 나라 위?" 퀴즈.
import { useEffect, useMemo, useState } from "react";
import { groundTrack, project, quizChoices, whereIs, type Country, type LatLon } from "@/lib/globe";
import type { SatRec } from "@/lib/passes";
import { skyPoint } from "@/lib/passes";
import { Chip, Panel, SectionHead, Source, TabCard } from "@/components/ui/Kit";

const R = 120;
const JEJU: LatLon = { lat: 33.5, lon: 126.5 };

export default function IssGlobe({ satrec, clock }: { satrec: SatRec; clock: Date }) {
  const [countries, setCountries] = useState<Country[] | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  useEffect(() => {
    fetch("/geo/countries-110m.json")
      .then((r) => r.json())
      .then((d: { c: Country[] }) => setCountries(d.c))
      .catch(() => setCountries([]));
  }, []);

  // 1분마다 다시 계산(시계는 1초마다 바뀌어도)
  const minute = Math.floor(clock.getTime() / 60000);
  const here = useMemo(() => skyPoint(satrec, new Date(minute * 60000)), [satrec, minute]);
  const track = useMemo(() => groundTrack(satrec, new Date(minute * 60000), 90, 60), [satrec, minute]);
  // 퀴즈는 문제를 낸 순간의 위치로 고정(움직여도 정답이 바뀌지 않게)
  const [quizAt, setQuizAt] = useState(minute);
  const quizPoint = useMemo(() => skyPoint(satrec, new Date(quizAt * 60000)), [satrec, quizAt]);
  const answer = countries && quizPoint ? whereIs(quizPoint, countries) : null;
  const choices = answer ? quizChoices(answer.name, quizAt) : [];

  if (!here) return null;
  const c: LatLon = { lat: here.lat, lon: here.lon };
  const pt = (p: LatLon) => project(p, c, R);
  const ringPath = (ring: [number, number][]) => {
    const pts = ring.map(([lon, lat]) => pt({ lat, lon }));
    if (!pts.some((q) => q.front)) return "";
    return "M" + pts.map((q) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join("L") + "Z";
  };
  // 앞면에 있는 길만 이어 그리기(뒤로 넘어가면 끊음)
  const segs: string[] = [];
  let cur: string[] = [];
  for (const p of track) {
    const q = pt(p);
    if (q.front) cur.push(`${q.x.toFixed(1)},${q.y.toFixed(1)}`);
    else if (cur.length) {
      segs.push(cur.join(" "));
      cur = [];
    }
  }
  if (cur.length) segs.push(cur.join(" "));
  const jeju = pt(JEJU);
  const hit = pick && answer ? pick === answer.name : null;

  return (
    <Panel>
      <SectionHead title="지금 우주 집은 어디?" sub="지구본으로 보기" right={<Chip tone="sea">90분 = 지구 한 바퀴</Chip>} />
      <div className="grid items-center gap-4 rounded-card bg-gradient-to-b from-[#101a43] to-[#08152c] p-3 text-white sm:p-5 md:grid-cols-[minmax(0,1.1fr)_minmax(260px,.9fr)]">
      <div className="min-w-0 rounded-2xl bg-[#080f28]/60 p-2 sm:p-4">
      <svg viewBox={`${-R - 10} ${-R - 10} ${2 * R + 20} ${2 * R + 20}`} className="mx-auto aspect-square w-full max-w-[440px]" role="img" aria-label="우주 집 바로 아래를 가운데에 둔 지구본과 앞으로 90분 동안 지나갈 길">
        <defs>
          <radialGradient id="globeSea" cx="38%" cy="32%" r="75%">
            <stop offset="0%" stopColor="#8fd3ff" />
            <stop offset="100%" stopColor="#1f5f8a" />
          </radialGradient>
          <radialGradient id="globeShine" cx="35%" cy="28%" r="60%">
            <stop offset="0%" stopColor="#fff" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle r={R + 6} fill="#8fd3ff" opacity="0.18" />
        <circle r={R} fill="url(#globeSea)" />
        {countries?.map((k) =>
          k.p.map((ring, i) => {
            const d = ringPath(ring);
            return d ? <path key={`${k.n}${i}`} d={d} fill={pick && answer?.land && k.n === answer.name ? "#ffd166" : "#9ed86f"} stroke="#3d5946" strokeWidth="0.6" /> : null;
          }),
        )}
        <circle r={R} fill="url(#globeShine)" />
        {segs.map((s, i) => (
          <polyline key={i} points={s} fill="none" stroke="#ffd166" strokeWidth="2.4" strokeDasharray="5 4" strokeLinecap="round" />
        ))}
        {jeju.front && (
          <g transform={`translate(${jeju.x} ${jeju.y})`}>
            <circle r="4" fill="#ff8a3d" stroke="#fff" strokeWidth="1.5" />
            <text y="-7" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#fff" stroke="#192024" strokeWidth="2.5" paintOrder="stroke">제주</text>
          </g>
        )}
        <circle r="9" fill="#fff7c2" opacity="0.6" />
        <rect x="-9" y="-3" width="6" height="6" fill="#8fb4ff" stroke="#192024" strokeWidth="0.8" />
        <rect x="3" y="-3" width="6" height="6" fill="#8fb4ff" stroke="#192024" strokeWidth="0.8" />
        <circle r="2.6" fill="#ffe08a" stroke="#192024" strokeWidth="0.8" />
      </svg>
      </div>
      <div className="grid content-center gap-3">
      <div className="rounded-2xl bg-[#fff4df] p-3 text-[#302820]"><b className="block text-lg">지금 우주 집은 어디?</b><p className="mt-1 text-sm">가운데가 우주 집 바로 아래예요. 노란 점선은 앞으로 90분 동안 지나갈 길이에요.</p></div>

      {answer && (
        <TabCard tab="퀴즈 · 지금 어느 나라 위?" tone="sea">
          <p className="font-bold">우주 집은 지금 어느 나라(바다) 위에 있을까?</p>
          <div className="grid grid-cols-3 gap-2">
            {choices.map((n) => (
              <button
                key={n}
                type="button"
                disabled={!!pick}
                onClick={() => setPick(n)}
                className={`min-h-12 rounded-xl border-2 px-2 font-bold ${pick && n === answer.name ? "border-[#3f8a3a] bg-[#e8f6e3]" : pick === n ? "border-energy bg-energy/10" : "border-ink/70 bg-white"}`}
              >
                {n}
              </button>
            ))}
          </div>
          {pick && (
            <p role="status" className="text-sm">
              {hit ? "맞았어요! " : "아쉬워요! "}지금 우주 집 아래는 <b>{answer.name}</b>
              {answer.land ? "예요." : "예요. 지구의 대부분은 바다라서 바다 위를 지날 때가 많아요."}
              <button type="button" onClick={() => (setPick(null), setQuizAt(minute))} className="ml-2 font-bold underline">
                한 번 더
              </button>
            </p>
          )}
        </TabCard>
      )}
      {!answer && <div className="rounded-2xl bg-white/10 p-4 text-sm">지구 위치 자료를 불러오는 중이에요.</div>}
      </div>
      </div>
      <Source>나라 경계: Natural Earth 1:110m(퍼블릭 도메인). 작은 섬은 빠질 수 있고, 바다 이름은 대략이에요.</Source>
    </Panel>
  );
}
