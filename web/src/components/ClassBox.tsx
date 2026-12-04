"use client";

// 아이: 학급 코드로 들어가서 오늘 일기를 선생님께 보내기. 로그인 없이 닉네임 + 코드만.
import { School } from "lucide-react";
import { InlineIcon } from "@/components/kid/KidUI";
import { useEffect, useState } from "react";
import { ClassTree } from "@/components/ClassTree";
import { MyPraise } from "@/components/Praise";
import { VoteButtons } from "@/components/ClassVote";
import { DEMO_ONLY, getClass, submitClassDiary } from "@/lib/api";
import { loadStudent, nicknameProblem, NICK_MAX, normalizeCode, prettyCode, saveStudent, type StudentClass } from "@/lib/classroom";
import type { DiaryEntry } from "@/lib/diary";

export default function ClassBox({ today }: { today?: DiaryEntry }) {
  const [student, setStudent] = useState<StudentClass | null>(null);
  const [code, setCode] = useState("");
  const [nick, setNick] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    // 이 기기에 저장된 학급(브라우저에만 있음)을 화면이 뜬 뒤 읽습니다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStudent(loadStudent());
  }, []);

  const join = async () => {
    const c = normalizeCode(code);
    if (!c) return setMsg("학급 코드는 6글자예요. 칠판의 코드를 다시 확인해 주세요.");
    const problem = nicknameProblem(nick);
    if (problem) return setMsg(problem);
    setBusy(true);
    setMsg("");
    try {
      const info = await getClass(c);
      const s = { code: info.code, name: info.name, nickname: nick.trim() };
      saveStudent(s);
      setStudent(s);
      setMsg(`${info.name}에 들어왔어요!`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const send = async () => {
    if (!student || !today) return;
    setBusy(true);
    setMsg("");
    try {
      await submitClassDiary(student.code, student.nickname, today);
      setMsg("선생님께 보냈어요! 고쳐 쓰고 다시 보내면 새 것으로 바뀌어요.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="class-h" className="grid gap-2 rounded-[28px] bg-white/95 p-4 shadow-[0_8px_30px_rgba(28,35,39,0.08)] print:hidden">
      <h2 id="class-h" className="text-lg font-bold"><InlineIcon icon={School} />우리 반에 내기</h2>
      {DEMO_ONLY ? (
        <p className="text-sm text-muted">데모 화면에서는 서버가 없어서 학급 코드를 쓸 수 없어요. 일기는 이 기기에 저장돼요.</p>
      ) : student ? (
        <>
          <p className="text-sm">
            <b>{student.name}</b> <span className="font-mono">({prettyCode(student.code)})</span> · 닉네임 <b>{student.nickname}</b>
          </p>
          <VoteButtons code={student.code} nickname={student.nickname} />
          <ClassTree code={student.code} />
          <MyPraise code={student.code} nickname={student.nickname} />
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" disabled={!today || busy} onClick={send} className="rounded-full bg-[#ff8a3d] px-4 py-1.5 font-bold text-white disabled:opacity-40">
              오늘 일기 선생님께 보내기
            </button>
            <button
              type="button"
              onClick={() => {
                saveStudent(null);
                setStudent(null);
                setMsg("");
              }}
              className="text-xs text-muted underline"
            >
              반에서 나가기
            </button>
          </div>
          {!today && <p className="text-xs text-muted">먼저 위에서 오늘 일기를 적어 주세요.</p>}
          {today?.demo && <p className="text-xs text-muted">지금 일기는 데모 데이터로 적은 거예요. 선생님 화면에 &ldquo;데모&rdquo;로 표시돼요.</p>}
        </>
      ) : (
        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
          <label className="grid gap-1 text-sm">
            학급 코드
            <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="ABC-DEF" autoCapitalize="characters" className="w-full min-w-0 rounded-2xl border border-[#f1e6d8] px-3 py-2 font-mono uppercase" />
          </label>
          <label className="grid gap-1 text-sm">
            닉네임 (별명, {NICK_MAX}글자까지)
            <input value={nick} maxLength={NICK_MAX} onChange={(e) => setNick(e.target.value)} placeholder="예: 바람돌이" className="w-full min-w-0 rounded-2xl border border-[#f1e6d8] px-3 py-2" />
          </label>
          <button type="button" disabled={busy} onClick={join} className="rounded-full bg-[#ff8a3d] px-4 py-2 font-bold text-white disabled:opacity-40">
            들어가기
          </button>
          <p className="text-xs text-muted sm:col-span-3">진짜 이름·전화번호·사는 곳은 적지 않아요. 선생님만 우리 반 일기를 보고, 보호자는 선생님께 받은 초대 코드로 내 기록만 볼 수 있어요.</p>
        </div>
      )}
      {msg && (
        <p role="status" className="text-sm">
          {msg}
        </p>
      )}
    </section>
  );
}
