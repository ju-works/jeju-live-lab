"use client";

// 학급 함께 예측: "지금 제주 바람은 어느 정도일까?" 아이는 한 표, 선생님 큰 화면은 반 막대그래프 → 실제 값 공개.
// 순위 · 이름 없이 숫자만. 정답은 지금 실시간 바람(useNow)으로.
import { useCallback, useEffect, useState } from "react";
import { getVotes, submitVote, type VoteKey, type VoteCounts } from "@/lib/api";
import { useNow } from "@/hooks/useNow";
import { num } from "@/lib/format";

export const VOTES: { key: VoteKey; emoji: string; label: string; hint: string }[] = [
  { key: "calm", emoji: "🍃", label: "약해요", hint: "3 m/s 아래" },
  { key: "mid", emoji: "🌬️", label: "보통이에요", hint: "3 ~ 7 m/s" },
  { key: "strong", emoji: "💨", label: "세요", hint: "8 m/s 이상" },
];

/** 실제 바람 → 답(약 · 보통 · 셈) */
export function windClass(wind: number | null | undefined): VoteKey | null {
  if (wind == null) return null;
  return wind < 3 ? "calm" : wind < 8 ? "mid" : "strong";
}

/** 아이: 한 표 내기 */
export function VoteButtons({ code, nickname }: { code: string; nickname: string }) {
  const [mine, setMine] = useState<VoteKey | null>(null);
  const [msg, setMsg] = useState("");
  const pick = (k: VoteKey) =>
    submitVote(code, nickname, k)
      .then(() => {
        setMine(k);
        setMsg("냈어! 선생님 큰 화면에서 같이 확인해요.");
      })
      .catch((e) => setMsg(e instanceof Error ? e.message : "보내지 못했어요."));
  return (
    <div className="grid gap-2 rounded-2xl bg-[#f4f8ff] p-3">
      <b>🗳️ 학급 함께 예측: 지금 제주 바람은 어느 정도일까?</b>
      <div className="flex flex-wrap gap-2">
        {VOTES.map((v) => (
          <button key={v.key} type="button" onClick={() => pick(v.key)} aria-pressed={mine === v.key} className={`squishy rounded-2xl border-2 px-3 py-2 text-sm font-bold ${mine === v.key ? "border-[#3b4bc8] bg-white" : "border-transparent bg-white/70"}`}>
            {v.emoji} {v.label}
          </button>
        ))}
      </div>
      {msg && <p className="text-xs text-muted">{msg}</p>}
    </div>
  );
}

/** 선생님 큰 화면: 반 막대그래프 → 실제 값 공개 */
export function VoteBoard({ code }: { code: string }) {
  const now = useNow();
  const wind = now.status === "ready" ? now.data.layers.coast?.wind : null;
  const [c, setC] = useState<VoteCounts | null>(null);
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState("");
  const load = useCallback(() => getVotes(code).then(setC).catch((e) => setErr(e instanceof Error ? e.message : "못 받았어요.")), [code]);
  useEffect(() => {
    load();
    const t = setInterval(load, 5000); // 아이들이 내는 동안 5초마다 새로
    return () => clearInterval(t);
  }, [load]);
  const answer = windClass(wind);
  const max = Math.max(1, ...VOTES.map((v) => c?.counts[v.key] ?? 0));
  return (
    <section className="grid gap-3 rounded-card border border-line bg-surface p-4" aria-label="학급 함께 예측">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">🗳️ 학급 함께 예측 · 지금 제주 바람은?</h2>
        <span className="text-sm text-muted">오늘 {c?.total ?? 0}명 냈어요</span>
      </div>
      <ul className="grid gap-2">
        {VOTES.map((v) => {
          const n = c?.counts[v.key] ?? 0;
          const hit = open && answer === v.key;
          return (
            <li key={v.key} className="grid grid-cols-[7rem_minmax(0,1fr)_2.5rem] items-center gap-2">
              <span className="font-bold">
                {v.emoji} {v.label}
              </span>
              <span className="h-7 overflow-hidden rounded-full bg-[#f1e6d8]">
                <span className={`block h-full rounded-full transition-all ${hit ? "bg-[#2f9a57]" : "bg-[#ff8a3d]"}`} style={{ width: `${(n / max) * 100}%` }} />
              </span>
              <b className="text-right">{n}</b>
            </li>
          );
        })}
      </ul>
      {open ? (
        <p className="rise-in text-lg" role="status">
          지금 제주 바람 <b>{num(wind, " m/s")}</b> → 정답은 <b>{VOTES.find((v) => v.key === answer)?.label ?? "—"}</b>! 우리 반 {answer ? (c?.counts[answer] ?? 0) : 0}명이 맞혔어요 🎉
        </p>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="w-fit rounded-full bg-[#5a2a10] px-4 py-2 font-bold text-white">
          실제 값 공개하기
        </button>
      )}
      <p className="text-xs text-muted">이름 없이 숫자만 보여요. 기준: {VOTES.map((v) => `${v.label} ${v.hint}`).join(" · ")}</p>
      {err && <p className="text-xs text-[#c0392b]">{err}</p>}
    </section>
  );
}
