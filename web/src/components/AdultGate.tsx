"use client";

// 어른 확인 문. 선생님 화면(학습지 · 학급 코드 지우기 · 큰 화면 수업)에 아이가 들어가지 않게, 어른 · 선생님 비밀번호를 물어봐요.
// (어린이 앱 벤치마킹: 설정 · 관리 화면 앞의 "보호자 확인") 비밀번호는 서버 환경변수(ADULT_PIN)에만 있고, 맞는지는 서버(/api/adult)가 판단해요.
// 통과는 이 창(탭)을 닫을 때까지만 기억하고, 위쪽 '어른 메뉴 나가기'로 바로 잠글 수 있어요. 세 번 틀리면 30초 쉬어요.
import { Lock, LogOut } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { checkPin, MAX_TRIES, WAIT_MS, type PinResult } from "@/lib/adultGate";

const KEY = "jejulivelab.adult.v1";

export default function AdultGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [ok, setOk] = useState<boolean | null>(null);
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<PinResult | null>(null); // 설정 안 됨 · 연결 안 됨 안내
  const [wrong, setWrong] = useState(0);
  const [waitUntil, setWaitUntil] = useState(0);
  const [left, setLeft] = useState(0); // 쉬는 시간(초)
  const [demoPin, setDemoPin] = useState(false);

  useEffect(() => {
    // 지금 비밀번호가 시연용 기본값(0000)인지 서버에 물어봐요(값 자체는 받지 않음).
    // 실제 서비스로 바꾸면(ADULT_PIN_SHA256을 다른 값으로) 이 안내는 자동으로 사라져요.
    let alive = true;
    fetch("/api/adult")
      .then((r) => r.json())
      .then((d: { demoPin?: boolean }) => {
        if (alive) setDemoPin(!!d.demoPin);
      })
      .catch(() => {
        /* 못 받아 오면 안내를 보여 주지 않아요(안전 쪽) */
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    // 브라우저에만 있는 값이라 화면이 뜬 뒤에 정해요.
    let pass = false;
    try {
      pass = sessionStorage.getItem(KEY) === "1";
      localStorage.removeItem(KEY); // 예전처럼 기기에 오래 기억하던 통과 기록은 지워요
    } catch {
      /* 저장소를 못 쓰면 매번 물어봐요 */
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOk(pass);
  }, []);

  useEffect(() => {
    if (!waitUntil) return;
    const id = window.setInterval(() => {
      const s = Math.ceil((waitUntil - Date.now()) / 1000);
      if (s <= 0) {
        setWaitUntil(0);
        setWrong(0);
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
        <div className="sticky top-0 z-40 flex items-center justify-between gap-2 bg-[#2f3a8f] px-4 py-1.5 text-sm text-white print:hidden">
          <span className="flex min-w-0 items-center gap-1.5 font-bold">
            <Lock size={14} className="shrink-0" aria-hidden="true" /> 어른 확인 완료
          </span>
          <button type="button" onClick={leave} className="flex min-h-11 shrink-0 items-center gap-1 rounded-full bg-white/15 px-3 font-bold hover:bg-white/25">
            <LogOut size={14} aria-hidden="true" /> 나가기 · 잠그기
          </button>
        </div>
        {children}
      </>
    );

  const waiting = waitUntil > 0;
  const check = async (e: React.FormEvent) => {
    e.preventDefault();
    if (waiting || busy || !answer) return;
    setBusy(true);
    const r = await checkPin(answer);
    setBusy(false);
    if (r === "unset" || r === "offline") {
      setProblem(r);
      return;
    }
    setProblem(null);
    if (r === "ok") {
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
  };

  return (
    <main className="grid min-h-screen place-items-center bg-[#eef0f8] px-4 py-10">
      <form onSubmit={check} className="grid w-full max-w-sm gap-3 rounded-[28px] bg-white p-6 text-center shadow-[0_6px_0_rgba(47,58,143,0.12)]">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#2f3a8f1f] text-[#2f3a8f]">
          <Lock size={26} aria-hidden="true" />
        </span>
        <h1 className="text-xl font-extrabold">어른 메뉴 · 선생님 · 보호자 확인</h1>
        <p className="text-sm text-muted">여기는 어른이 쓰는 화면이에요. 어른 · 선생님 비밀번호를 적어 주세요.</p>
        <label className="grid gap-1 text-lg font-bold">
          비밀번호
          <input
            type="password"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            maxLength={64}
            autoComplete="off"
            aria-label="어른 · 선생님 비밀번호"
            disabled={waiting}
            className="min-h-11 rounded-2xl border border-[#d8dcf0] px-3 text-center disabled:bg-[#f3f4f9]"
            autoFocus
          />
          {demoPin && !waiting && <span className="text-xs font-normal text-muted">시연용 PIN : 0000</span>}
        </label>
        {waiting ? (
          <p className="text-sm font-bold text-[#d64545]" role="status">
            {MAX_TRIES}번 틀렸어요. {left || WAIT_MS / 1000}초 뒤에 다시 적을 수 있어요.
          </p>
        ) : (
          wrong > 0 && (
            <p className="text-sm font-bold text-[#d64545]" role="status">
              비밀번호가 달라요. (남은 기회 {MAX_TRIES - wrong}번)
            </p>
          )
        )}
        {problem === "unset" && (
          <p className="text-sm text-[#d64545]" role="status">
            아직 비밀번호가 정해지지 않았어요. 관리하는 분이 서버 환경변수 <b>ADULT_PIN</b> 을 정해 주세요.
          </p>
        )}
        {problem === "offline" && (
          <p className="text-sm text-[#d64545]" role="status">
            지금은 확인할 수 없어요. 인터넷 연결을 보고 다시 눌러 주세요.
          </p>
        )}
        <button type="submit" disabled={waiting || busy} className="min-h-11 rounded-full bg-[#2f3a8f] font-bold text-white disabled:opacity-40">
          {busy ? "확인하는 중…" : "들어가기"}
        </button>
        <Link href="/" className="flex min-h-14 items-center justify-center rounded-full bg-[#ff8a3d] text-base font-extrabold text-white">
          어린이는 여기! 처음 화면으로
        </Link>
        <p className="text-xs text-muted">통과하면 이 창을 닫을 때까지만 기억해요.</p>
      </form>
    </main>
  );
}
