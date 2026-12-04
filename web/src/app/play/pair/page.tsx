"use client";

// 짝 퀴즈: 한 기기를 짝과 주고받아요. 출제자가 문제 틀을 고르면 → 짝이 맞히기 → 실시간 값 공개 → 역할 바꾸기. 순위 · 점수판 없음.
import { Users } from "lucide-react";
import { useState } from "react";
import { KidCard, KidPage, PageHead } from "@/components/kid/KidUI";
import { useNow } from "@/hooks/useNow";
import { makeQuiz, QUIZ_KINDS, type Quiz } from "@/lib/together";

export default function PairQuizPage() {
  const now = useNow();
  const [asker, setAsker] = useState<1 | 2>(1);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const solver = asker === 1 ? 2 : 1;
  const swap = () => {
    setAsker(solver);
    setQuiz(null);
    setPick(null);
  };

  return (
    <KidPage>
      <PageHead icon={Users} title="짝 퀴즈" sub="오늘 제주 값으로 짝에게 문제를 내요. 한 기기를 주고받아요." say="짝이 맞힐 수 있을까?" mood="wow" />
      <KidCard className="grid gap-3">
        {now.status !== "ready" ? (
          <p>{now.status === "loading" ? "오늘 제주 값을 받는 중이에요…" : "오늘 값을 받지 못해서 문제를 만들 수 없어요 —"}</p>
        ) : !quiz ? (
          <>
            <p className="text-xl font-extrabold">🙋 {asker}번 친구가 문제를 골라요</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {QUIZ_KINDS.map((k) => {
                const q = makeQuiz(k.kind, now.data);
                return (
                  <button key={k.kind} type="button" disabled={!q} onClick={() => setQuiz(q)} className="squishy grid min-h-24 place-items-center rounded-3xl bg-[#fff4e2] p-3 text-lg font-bold disabled:opacity-40">
                    <span className="text-4xl" aria-hidden="true">{k.emoji}</span>
                    {k.label}
                    {!q && <span className="text-xs font-normal text-muted">오늘 값 없음</span>}
                  </button>
                );
              })}
            </div>
            <p className="text-sm text-muted">정답은 화면에 숨겨져 있어요. 고르면 {solver}번 친구에게 기기를 건네요.</p>
          </>
        ) : (
          <>
            <p className="text-sm font-bold text-[#e0661a]">{solver}번 친구 차례</p>
            <p className="text-2xl font-extrabold">{quiz.q}</p>
            <div className="grid gap-2 sm:grid-cols-3">
              {quiz.options.map((o) => {
                const right = pick && o === quiz.answer;
                const wrong = pick === o && o !== quiz.answer;
                return (
                  <button key={o} type="button" disabled={!!pick} onClick={() => setPick(o)} className={`squishy min-h-16 rounded-3xl border-4 px-3 text-xl font-bold ${right ? "border-[#2f9a57] bg-[#e8f7ee]" : wrong ? "border-[#ff8a3d] bg-[#fff4e2]" : "border-transparent bg-[#f4f6ff]"}`}>
                    {o}
                  </button>
                );
              })}
            </div>
            {pick && (
              <div className="rise-in grid gap-1" role="status">
                <p className="text-xl font-bold">{pick === quiz.answer ? "맞았어! 🎉" : "아깝다! 그래도 좋은 생각이었어."} 실제 값은 <b>{quiz.answer}</b></p>
                <p className="text-xs text-muted">출처: {quiz.source}</p>
                <button type="button" onClick={swap} className="mt-2 w-fit rounded-full bg-[#5a2a10] px-5 py-2 font-bold text-white">
                  🔄 역할 바꾸기 ({solver}번이 문제 내기)
                </button>
              </div>
            )}
          </>
        )}
      </KidCard>
    </KidPage>
  );
}
