"use client";

// 어른 확인 문. 선생님 화면(학습지 · 학급 코드 지우기)에 아이가 실수로 들어가지 않게, 어른은 쉽게 푸는 셈 하나를 물어봐요.
// (어린이 앱 벤치마킹: 설정 · 관리 화면 앞의 "보호자 확인") 보안 장치가 아니라 실수 막기예요. 통과하면 이 기기에 기억합니다.
import { GraduationCap } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

const KEY = "jejulivelab.adult.v1";

export default function AdultGate({ children }: { children: React.ReactNode }) {
  const [ok, setOk] = useState<boolean | null>(null);
  const [q, setQ] = useState<[number, number]>([0, 0]);
  const [answer, setAnswer] = useState("");
  const [wrong, setWrong] = useState(false);

  useEffect(() => {
    // 브라우저에만 있는 값과 무작위 수라서 화면이 뜬 뒤에 정해요.
    let pass = false;
    try {
      pass = localStorage.getItem(KEY) === "1";
    } catch {
      /* 저장소를 못 쓰면 매번 물어봐요 */
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOk(pass);
    setQ([12 + Math.floor(Math.random() * 30), 13 + Math.floor(Math.random() * 30)]);
  }, []);

  if (ok === null) return null;
  if (ok) return <>{children}</>;

  const check = (e: React.FormEvent) => {
    e.preventDefault();
    if (Number(answer) === q[0] + q[1]) {
      try {
        localStorage.setItem(KEY, "1");
      } catch {
        /* 기억 못 해도 이번에는 들어가요 */
      }
      setOk(true);
    } else {
      setWrong(true);
      setAnswer("");
    }
  };

  return (
    <main className="grid min-h-screen place-items-center bg-[#f7f2ea] px-4 py-10">
      <form onSubmit={check} className="grid w-full max-w-sm gap-3 rounded-[28px] bg-white p-6 text-center shadow-[0_6px_0_rgba(47,58,143,0.12)]">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#2f3a8f1f] text-[#2f3a8f]">
          <GraduationCap size={28} aria-hidden="true" />
        </span>
        <h1 className="text-xl font-extrabold">선생님 · 보호자 확인</h1>
        <p className="text-sm text-muted">여기는 어른이 쓰는 화면이에요. 아래 셈의 답을 적어 주세요.</p>
        <label className="grid gap-1 text-lg font-bold">
          {q[0]} + {q[1]} = ?
          <input value={answer} onChange={(e) => setAnswer(e.target.value.replace(/\D/g, ""))} inputMode="numeric" aria-label="셈의 답" className="min-h-11 rounded-2xl border border-[#d8dcf0] px-3 text-center" autoFocus />
        </label>
        {wrong && <p className="text-sm font-bold text-[#d64545]">답이 달라요. 다시 적어 주세요.</p>}
        <button type="submit" className="min-h-11 rounded-full bg-[#2f3a8f] font-bold text-white">
          들어가기
        </button>
        <Link href="/" className="text-sm text-muted underline-offset-2 hover:underline">
          아이라면 처음 화면으로 돌아가요
        </Link>
      </form>
    </main>
  );
}
