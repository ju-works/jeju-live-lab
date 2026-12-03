"use client";

// 일주일 달 모양 × 하루 물 높이 차. 새달·보름 무렵에 막대가 길어지는지 스스로 찾아보게(관측만).
// 달은 늘 계산해서 보여 주고, 물 높이 차를 받지 못한 날은 "—"로 비워요.
import { useEffect, useState } from "react";
import { fetchTideWeek } from "@/lib/api";
import { moonOf, moonPath, nearNewOrFull, nextNewOrFull, type TideDay } from "@/lib/moonweek";
import { Chip, Panel, SectionHead, Source, SpeechTip } from "@/components/ui/Kit";

function weekAround(today: Date): TideDay[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today.getTime() + (i - 3) * 86400000);
    return { date: d.toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" }), high_cm: null, low_cm: null, range_cm: null };
  });
}

export default function MoonTideWeek() {
  const [days, setDays] = useState<TideDay[]>(() => weekAround(new Date()));
  const [why, setWhy] = useState<string | null>(null);
  useEffect(() => {
    const c = new AbortController();
    fetchTideWeek(c.signal)
      .then((w) => setDays(w.days))
      .catch((e: Error) => !c.signal.aborted && setWhy(e.message));
    return () => c.abort();
  }, []);
  const max = Math.max(1, ...days.map((d) => d.range_cm ?? 0));
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
  // 이번 주에 새달·보름이 없으면 다음 새달·보름 날짜를 알려 줘요(계산).
  const hasBig = days.some((d) => nearNewOrFull(moonOf(d.date).phase));
  const next = hasBig ? null : nextNewOrFull(days[days.length - 1].date);

  return (
    <Panel>
      <SectionHead title="일주일 달과 바다" sub="달 모양 × 물 높이 차" right={<Chip tone="sea">7일</Chip>} />
      <SpeechTip mood="think">막대는 하루 동안 가장 높은 물과 가장 낮은 물의 <b>차이</b>예요. 새달·보름 무렵에 막대가 길어지나요?</SpeechTip>
      <div className="grid grid-cols-7 items-end gap-1 text-center text-[11px]">
        {days.map((d) => {
          const m = moonOf(d.date);
          const big = nearNewOrFull(m.phase);
          return (
            <div key={d.date} className={`grid gap-1 rounded-2xl py-1.5 ${d.date === today ? "bg-[#eef0fd] font-bold ring-2 ring-[#c9d0f7]" : big ? "bg-[#fff8ee]" : ""}`}>
              <div className="flex h-24 items-end justify-center">
                {d.range_cm != null ? (
                  <div className="w-5 rounded-t-md bg-sea" style={{ height: `${(d.range_cm / max) * 100}%` }} title={`${d.range_cm}cm`} />
                ) : (
                  <span className="text-muted">—</span>
                )}
              </div>
              {d.range_cm != null && <span>{Math.round(d.range_cm)}cm</span>}
              <svg viewBox="-12 -12 24 24" className={`mx-auto h-7 w-7 ${big ? "drop-shadow-[0_0_4px_#ffd166]" : ""}`} aria-label={`${m.name}, 월령 ${m.age}일`}>
                <circle r="10" fill="#2b3d7a" />
                <path d={moonPath(m.phase, 10)} fill="#ffe08a" />
              </svg>
              <span className={big ? "font-bold text-energy" : ""}>{m.name}</span>
              <span className="text-muted">{Number(d.date.slice(5, 7))}/{Number(d.date.slice(8))}</span>
            </div>
          );
        })}
      </div>
      {next && (
        <p className="text-sm">
          이번 주에는 새달·보름이 없어요. 다음 {next.kind}은 {Number(next.date.slice(5, 7))}월 {Number(next.date.slice(8))}일쯤이에요. 그 무렵에 다시 와서 막대를 비교해 봐요!
        </p>
      )}
      {why && <p className="text-sm">물 높이 차를 받지 못해서 막대는 비웠어요({why}). 달 모양은 계산이라 그대로 보여요.</p>}
      <p className="rounded-[20px] bg-[#e8f3f7] px-3 py-2 text-sm">
        <b className="text-sea">알아 두기 · </b>달과 해가 한 줄로 서는 새달·보름 무렵에는 바닷물이 더 크게 오르내려요(사리). 실제로는 하루 이틀 늦게 가장 커지기도 해요. 내 눈으로 막대를 보고 찾아봐요!
      </p>
      <Source>출처: 달 모양 · 월령은 계산(SunCalc, 정오 기준) · 물 높이 차는 국립해양조사원 제주 예측 조위</Source>
    </Panel>
  );
}
