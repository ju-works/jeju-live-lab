"use client";

// 탐구 미션 카드 한 장. 학습 원칙(예측 → 관찰 → 놀람 → 이름 붙이기)대로, 정답과 이론 이름은
// 아이가 먼저 예측을 고른 뒤에만 보여 줍니다. 예측은 이 화면 안에서만 쓰고 저장하지 않습니다.
import { CircleCheck, CircleHelp, Lightbulb, Puzzle, Scale, Tag, ThumbsDown, ThumbsUp } from "lucide-react";
import { InlineIcon } from "@/components/kid/KidUI";
import { useState } from "react";
import type { Lab, Mission } from "@/data/missions";
import { bandText } from "@/lib/ageBand";
import CrewAvatar from "@/components/CrewAvatar";
import { crewOfMission } from "@/data/crew";
import { artSrc } from "@/lib/art";
import { useProgress } from "@/hooks/useProgress";
import { markDone, pieces, PIECES } from "@/lib/progress";

export const LAB_COLOR: Record<Lab, string> = {
  energy: "var(--color-energy)",
  space: "var(--color-space)",
  earth: "var(--color-sea)",
  bio: "var(--color-land)",
};

const GUESSES = [
  { label: "맞을 것 같아요", icon: ThumbsUp, color: "#2f9a57" },
  { label: "잘 모르겠어요", icon: CircleHelp, color: "#e8a21a" },
  { label: "아닐 것 같아요", icon: ThumbsDown, color: "#d64545" },
];

export default function MissionCard({ mission, answer, loading, compact = false }: { mission: Mission; answer: string | null; loading: boolean; compact?: boolean }) {
  const [guess, setGuess] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const revealed = guess !== null;
  const p = useProgress();
  // 유아 · 저학년만 하는 도전: 큰 그림 단추 하나로(원터치). 3학년 이상이 섞이면 원리 · 수치 비교까지.
  const young = mission.ages.every((a) => a === "유치원" || a === "1~2학년");
  const pick = (g: string) => {
    setGuess(g); // 기다림 없이 바로 결과
    markDone("mission", mission.id); // 예측까지 하면 도장 + 제주 미래 조각(이 기기에만)
  };
  const answerText = loading ? "불러오는 중이에요..." : (answer ?? (mission.answerFrom === "none" ? "직접 관찰해서 적어요" : "지금은 확인할 수 없어요"));

  return (
    <li className="grid content-start overflow-hidden rounded-[28px] bg-white shadow-[0_8px_30px_rgba(28,35,39,0.08)]" style={{ borderTop: `5px solid ${LAB_COLOR[mission.lab]}` }}>
      <img src={(compact && revealed ? artSrc("challenge-complete") : null) ?? mission.image} alt="" width={320} height={200} className={compact ? "h-[clamp(100px,16dvh,160px)] w-full object-contain" : "aspect-[8/5] w-full object-contain"} />
      <div className="grid gap-2 p-4">
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
          <span className="rounded-pill border border-line px-2 py-0.5">{mission.kind}</span>
          {mission.sample && <span className="rounded-pill bg-[#fff4e2] px-2 py-0.5 font-bold text-[#e8621a]">샘플 도전</span>}
          <span>{bandText(mission.ages)}</span>
          <span>· {mission.minutes}분</span>
        </div>
        <h3 className="text-lg font-bold">{mission.title}</h3>
        <p>🤔 {mission.question}</p>

        {!revealed ? (
          <div className="grid gap-2 rounded-2xl bg-[#fff4e2] p-3">
            <p className="text-sm font-bold">1. 먼저 예측해요</p>
            <p className="text-xs text-muted">활동 방법: ① 내 생각 고르기 → ② 오늘 실제 데이터 확인 → ③ 과학 이름 붙이기</p>
            {!young && (
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={40}
                placeholder="내 예측을 짧게 적어 봐요 (안 적어도 돼요)"
                aria-label={`${mission.title} 내 예측`}
                className="min-h-11 rounded-xl border border-line bg-white px-3 text-sm"
              />
            )}
            <div className="grid grid-cols-3 gap-2">
              {GUESSES.map((g) => (
                <button
                  key={g.label}
                  type="button"
                  onClick={() => pick(g.label)}
                  aria-label={g.label}
                  className={`squishy grid justify-items-center gap-1 rounded-2xl bg-white font-bold shadow-sm ${young ? "py-4 text-sm" : "py-2 text-xs"}`}
                >
                  <g.icon size={young ? 40 : 24} style={{ color: g.color }} aria-hidden="true" />
                  {g.label}
                </button>
              ))}
            </div>
            {!young && <p className="text-xs text-muted">예측을 고르면 오늘의 실제 데이터를 바로 보여 줘요.</p>}
          </div>
        ) : (
          <>
            <div className="pop-yes flex items-center gap-3 rounded-2xl bg-[#fff3e6] p-3">
              <span className="boing">
                <CrewAvatar id={crewOfMission(mission.id)} size={52} />
              </span>
              <span className="grid gap-0.5">
                <b className="text-sm">예측 완료! 오늘 제주가 알려 줄게.</b>
                <span className="flex items-center gap-1 text-xs font-bold text-[#e8621a]">
                  <Puzzle size={14} aria-hidden="true" /> 제주 미래 조각 {pieces(p)}/{PIECES}
                </span>
              </span>
            </div>
            <p className="text-sm text-muted">
              내 예측: <b className="text-ink">{guess}</b>
              {note && ` · “${note}”`}
            </p>
            <p className="rounded-xl bg-[#fffaf2] px-3 py-2 text-xs leading-relaxed text-[#5a2e14]">
              학습 피드백: 내 생각과 오늘의 실제 값이 같았나요? 기준(원리)과 오늘 데이터를 나란히 보며 차이를 찾아보세요.
            </p>
            {young ? (
              <div className="rounded-2xl bg-[#f2f7f9] p-4 text-center">
                <p className="text-xs text-muted">오늘 제주는</p>
                <p className="text-2xl font-bold">{answerText}</p>
              </div>
            ) : (
              // 고학년: 기준(원리)과 오늘 값을 나란히 놓고 비교
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="rounded-2xl bg-[#f7f2ea] p-3 text-sm">
                  <p className="text-xs font-bold text-muted">
                    <InlineIcon icon={Scale} size={14} />
                    기준(원리)
                  </p>
                  <p>{mission.howToCheck}</p>
                </div>
                <div className="rounded-2xl bg-[#f2f7f9] p-3 text-sm">
                  <p className="text-xs font-bold text-muted">
                    <InlineIcon icon={CircleCheck} size={14} />
                    2. 오늘의 실제 데이터
                  </p>
                  <p className="text-lg font-bold">{answerText}</p>
                </div>
              </div>
            )}
            {!young && (
              <p className="text-sm">
                <span className="text-muted">
                  <InlineIcon icon={Tag} size={16} />
                  3. 이름 붙이기 ·
                </span>{" "}
                <b className="rounded bg-[#fff3e6] px-1.5">{mission.theory}</b>
              </p>
            )}
            <p className="text-sm">
              <InlineIcon icon={Lightbulb} size={16} />{mission.futureLink} <span className="text-muted">— {mission.career}</span>
            </p>
            <button
              type="button"
              onClick={() => {
                setGuess(null);
                setNote("");
              }}
              className="min-h-11 justify-self-start text-sm text-muted underline underline-offset-2"
            >
              다시 예측하기
            </button>
          </>
        )}
      </div>
    </li>
  );
}
