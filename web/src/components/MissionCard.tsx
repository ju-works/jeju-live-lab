"use client";

// 탐구 미션 카드 한 장. 학습 원칙(예측 → 관찰 → 놀람 → 이름 붙이기)대로, 정답과 이론 이름은
// 아이가 먼저 예측을 고른 뒤에만 보여 줍니다. 예측은 이 화면 안에서만 쓰고 저장하지 않습니다.
import { CircleCheck, Lightbulb, Tag } from "lucide-react";
import { InlineIcon } from "@/components/kid/KidUI";
import { useState } from "react";
import type { Lab, Mission } from "@/data/missions";
import { markDone } from "@/lib/progress";

export const LAB_COLOR: Record<Lab, string> = {
  energy: "var(--color-energy)",
  space: "var(--color-space)",
  earth: "var(--color-sea)",
  bio: "var(--color-land)",
};

const GUESSES = ["맞을 것 같아요", "잘 모르겠어요", "아닐 것 같아요"];

export default function MissionCard({ mission, answer, loading }: { mission: Mission; answer: string | null; loading: boolean }) {
  const [guess, setGuess] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const revealed = guess !== null;
  const answerText = loading ? "불러오는 중이에요..." : (answer ?? (mission.answerFrom === "none" ? "직접 관찰해서 적어요" : "지금은 확인할 수 없어요"));

  return (
    <li className="grid content-start overflow-hidden rounded-[28px] bg-white shadow-[0_8px_30px_rgba(28,35,39,0.08)]" style={{ borderTop: `5px solid ${LAB_COLOR[mission.lab]}` }}>
      <img src={mission.image} alt="" width={320} height={200} className="aspect-[8/5] w-full object-cover" />
      <div className="grid gap-2 p-4">
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
          <span className="rounded-pill border border-line px-2 py-0.5">{mission.kind}</span>
          <span>{mission.ages.join(" · ")}</span>
          <span>· {mission.minutes}분</span>
        </div>
        <h3 className="text-lg font-bold">{mission.title}</h3>
        <p>🤔 {mission.question}</p>

        {!revealed ? (
          <div className="grid gap-2 rounded-2xl bg-[#fff4e2] p-3">
            <p className="text-sm font-bold">1. 먼저 예측해요</p>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={40}
              placeholder="내 예측을 짧게 적어 봐요 (안 적어도 돼요)"
              aria-label={`${mission.title} 내 예측`}
              className="rounded-lg border border-line px-2.5 py-1.5 text-sm"
            />
            <div className="flex flex-wrap gap-1.5">
              {GUESSES.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => {
                    setGuess(g);
                    markDone("mission", mission.id); // 예측까지 하면 도장(이 기기에만)
                  }}
                  className="rounded-full bg-white px-3 py-1 text-sm font-bold shadow-sm hover:bg-[#fff1e4]"
                >
                  {g}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted">예측을 고르면 오늘의 실제 데이터를 보여 줘요.</p>
          </div>
        ) : (
          <>
            <p className="text-sm text-muted">
              내 예측: {guess}
              {note && ` · “${note}”`}
            </p>
            <p className="text-sm text-muted"><InlineIcon icon={CircleCheck} size={16} />{mission.howToCheck}</p>
            <div className="rounded-2xl bg-[#f2f7f9] p-3 text-sm">
              <p className="font-mono text-[11px] tracking-wider text-muted">2. 확인 · 오늘의 실제 데이터</p>
              <p className="font-bold">{answerText}</p>
            </div>
            <p className="text-sm">
              <span className="text-muted"><InlineIcon icon={Tag} size={16} />3. 이름 붙이기 ·</span> <b>{mission.theory}</b>
            </p>
            <p className="text-sm">
              <InlineIcon icon={Lightbulb} size={16} />{mission.futureLink} <span className="text-muted">— {mission.career}</span>
            </p>
            <button
              type="button"
              onClick={() => {
                setGuess(null);
                setNote("");
              }}
              className="justify-self-start text-xs text-muted underline underline-offset-2"
            >
              다시 예측하기
            </button>
          </>
        )}
      </div>
    </li>
  );
}
