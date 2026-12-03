"use client";

// 어른 확인 문. 선생님 화면(학습지 · 학급 코드 지우기 · 큰 화면 수업)에 아이가 실수로 들어가지 않게, 글로 적힌 곱셈 하나를 물어봐요.
// (어린이 앱 벤치마킹: 설정 · 관리 화면 앞의 "보호자 확인") 보안 장치가 아니라 실수 막기예요.
// 통과는 이 창(탭)을 닫을 때까지만 기억하고, 위쪽 '어른 메뉴 나가기'로 바로 잠글 수 있어요. 세 번 틀리면 30초 쉬어요.
import { Lock, LogOut } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { makeQuestion, MAX_TRIES, WAIT_MS, type GateQuestion } from "@/lib/adultGate";

const KEY = "jejulivelab.adult.v1";

export default function AdultGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [ok, setOk] = useState<boolean | null>(null);
  const [q, setQ] = useState<GateQuestion>({ text: "", answer: -1 });
  const [answer, setAnswer] = useState("");
  const [wrong, setWrong] = useState(0);
  const [waitUntil, setWaitUntil] = useState(0);
  const [left, setLeft] = useState(0); // 쉬는 시간(초)

  useEffect(() => {
    // 브라우저에만 있는 값과 무작위 수라서 화면이 뜬 뒤에 정해요.
    let pass = false;
    try {
      pass = sessionStorage.getItem(KEY) === "1";
      localStorage.removeItem(KEY); // 예전처럼 기기에 오래 기억하던 통과 기록은 지워요
    } catch {
      /* 저장소를 못 쓰면 매번 물어봐요 */
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOk(pass);
    setQ(makeQuestion());
  }, []);

  useEffect(() => {
    if (!waitUntil) return;
    const id = window.setInterval(() => {
      const s = Math.ceil((waitUntil - Date.now()) / 1000);
      if (s <= 0) {
        setWaitUntil(0);
        setWrong(0);
        setQ(makeQuestion());
      }
      setLeft(Math.max(0, s));
    }, 1000);
    return () => window.clearInterval(id);
  }, [waitUntil]);

  if (ok === null) return null;

  const leave = () => {
    try {
      sessionStorage.removeItem(KEY);
    } catch {
      /* 그래도 처음 화면으로 */
    }
    router.push("/");
  };

  if (ok)
    return (
      <>
        <div className="sticky top-0 z-40 flex flex-wrap items-center justify-between gap-2 bg-[#2f3a8f] px-4 py-1.5 text-sm text-white print:hidden">
          <span className="flex items-center gap-1.5 font-bold">
            <Lock size={14} aria-hidden="true" /> 어른 메뉴 · 선생님 · 보호자만 써요
          </span>
          <button type="button" onClick={leave} className="flex min-h-9 items-center gap-1 rounded-full bg-white/15 px-3 font-bold hover:bg-white/25">
            <LogOut size={14} aria-hidden="true" /> 어른 메뉴 나가기(잠그기)
          </button>
        </div>
        {children}
      </>
    );

  const waiting = waitUntil > 0;
  const check = (e: React.FormEvent) => {
    e.preventDefault();
    if (waiting) return;
    if (Number(answer) === q.answer) {
      try {
        sessionStorage.setItem(KEY, "1");
      } catch {
        /* 기억 못 해도 이번에는 들어가요 */
      }
      setOk(true);
      return;
    }
    const n = wrong + 1;
    setWrong(n);
    setAnswer("");
    if (n >= MAX_TRIES) setWaitUntil(Date.now() + WAIT_MS);
    else setQ(makeQuestion());
  };

  return (
    <main className="grid min-h-screen place-items-center bg-[#eef0f8] px-4 py-10">
      <form onSubmit={check} className="grid w-full max-w-sm gap-3 rounded-[28px] bg-white p-6 text-center shadow-[0_6px_0_rgba(47,58,143,0.12)]">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#2f3a8f1f] text-[#2f3a8f]">
          <Lock size={26} aria-hidden="true" />
        </span>
        <h1 className="text-xl font-extrabold">어른 메뉴 · 선생님 · 보호자 확인</h1>
        <p className="text-sm text-muted">여기는 어른이 쓰는 화면이에요. 아래 곱셈의 답을 숫자로 적어 주세요.</p>
        <label className="grid gap-1 text-lg font-bold">
          {q.text} = ?
          <input
            value={answer}
            onChange={(e) => setAnswer(e.target.value.replace(/\D/g, ""))}
            inputMode="numeric"
            aria-label="곱셈의 답"
            disabled={waiting}
            className="min-h-11 rounded-2xl border border-[#d8dcf0] px-3 text-center disabled:bg-[#f3f4f9]"
            autoFocus
          />
        </label>
        {waiting ? (
          <p className="text-sm font-bold text-[#d64545]" role="status">
            {MAX_TRIES}번 틀렸어요. {left || WAIT_MS / 1000}초 뒤에 새 문제가 나와요.
          </p>
        ) : (
          wrong > 0 && (
            <p className="text-sm font-bold text-[#d64545]" role="status">
              답이 달라요. 새 문제예요. (남은 기회 {MAX_TRIES - wrong}번)
            </p>
          )
        )}
        <button type="submit" disabled={waiting} className="min-h-11 rounded-full bg-[#2f3a8f] font-bold text-white disabled:opacity-40">
          들어가기
        </button>
        <Link href="/" className="flex min-h-14 items-center justify-center rounded-full bg-[#ff8a3d] text-base font-extrabold text-white">
          어린이는 여기! 처음 화면으로
        </Link>
        <p className="text-xs text-muted">통과하면 이 창을 닫을 때까지만 기억해요.</p>
      </form>
    </main>
  );
}
