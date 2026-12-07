"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import CrewAvatar from "@/components/CrewAvatar";
import { CREW, CREW_ORDER, loadMate, MATE_CHANGE, randomCrewId, saveMate, type CrewId } from "@/data/crew";
import { loadMateName, PROFILE_NICK_MAX, PROFILE_NICK_MIN, saveMateName } from "@/components/kid/MateName";
import { loadStudent, nicknameProblem, normalizeCode, saveStudent } from "@/lib/classroom";
import { getClass } from "@/lib/api";

const CAROUSEL_FULL_BODY: Partial<Record<CrewId, string>> = {
  byeori: "/crew/profile-byeori.png",
  hallasan: "/crew/profile-hallasan.png",
};

export default function ProfileEditModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [draft, setDraft] = useState<CrewId>(() => loadMate());
  const [name, setName] = useState(() => loadMateName());
  const [error, setError] = useState("");
  const [classCode, setClassCode] = useState(() => loadStudent()?.code ?? "");
  const [busy, setBusy] = useState(false);
  const [customName, setCustomName] = useState(() => { const initialMate = loadMate(); return loadMateName() !== CREW[initialMate].name; });
  const trackRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef<number | null>(null);
  const choose = (id: CrewId) => {
    if (!customName) setName(CREW[id].name);
    setDraft(id);
    setError("");
  };
  const close = useCallback(() => { setError(""); onClose(); }, [onClose]);
  useEffect(() => {
    const refresh = () => {
      setDraft(loadMate());
      setName(loadMateName());
      const currentMate = loadMate();
      setCustomName(loadMateName() !== CREW[currentMate].name);
      setError("");
      setClassCode(loadStudent()?.code ?? "");
    };
    window.addEventListener(MATE_CHANGE, refresh);
    window.addEventListener("jejulivelab:profile-change", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(MATE_CHANGE, refresh);
      window.removeEventListener("jejulivelab:profile-change", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);
  if (!open) return null;
  const save = async () => {
    const next = name.trim();
    const problem = next ? (next.length < PROFILE_NICK_MIN || next.length > PROFILE_NICK_MAX ? "닉네임은 2자 이상 6자 이하로 입력해 주세요." : nicknameProblem(next)) : null;
    if (problem) return setError(problem);
    const code = classCode.trim() ? normalizeCode(classCode) : null;
    if (classCode.trim() && !code) return setError("학급 코드는 6자리로 입력해 주세요.");
    setBusy(true);
    setError("");
    try {
      const student = loadStudent();
      if (code && code !== student?.code) {
        const classroom = await getClass(code);
        saveStudent({ code: classroom.code, name: classroom.name, nickname: next || CREW[draft].name });
      } else if (student && code) {
        saveStudent({ ...student, nickname: next || CREW[draft].name });
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "학급 코드를 확인하지 못했어요.");
      setBusy(false);
      return;
    }
    saveMate(draft);
    saveMateName(next || CREW[draft].name);
    close();
  };
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/35 p-4" role="dialog" aria-modal="true" aria-label="프로필 설정" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="grid max-h-[92vh] w-full gap-3 overflow-auto rounded-[28px] bg-[#fffdf8] p-5 shadow-xl" style={{ maxWidth: "min(720px, calc(100vw - 2rem))" }}>
        <div className="flex items-center justify-between"><h2 className="text-xl font-extrabold">프로필 설정</h2><button type="button" onClick={close} aria-label="닫기" className="grid h-10 w-10 place-items-center rounded-full bg-[#f7f2ea] text-xl">×</button></div>
        <div className="flex items-center gap-3 rounded-2xl bg-[#fff3e6] p-3">
          <span key={draft} className="animate-[profile-in_.24s_ease-out]"><CrewAvatar id={draft} size={56} /></span>
          <div className="min-w-0"><b className="block text-lg">{CREW[draft].name}</b><span className="flex items-center gap-1 text-sm text-muted"><span aria-hidden="true">⌁</span>{CREW[draft].role}</span><span className="block text-xs text-muted">선택한 친구의 프로필 미리보기</span></div>
          <div className="ml-2 max-w-[48%] shrink-0 rounded-[24px] border-2 px-4 py-3 text-sm leading-relaxed" style={{ borderColor: "#f1bd83", backgroundColor: "#fff8ed" }}>
            {CREW[draft].lines[0]}<br />{CREW[draft].lines[1]}
          </div>
        </div>
        <section className="grid gap-2" aria-label="나의 탐구 친구 고르기">
          <div className="flex items-center justify-between"><h3 className="text-sm font-bold">나의 탐구 친구 고르기</h3><button type="button" onClick={() => choose(randomCrewId())} className="rounded-full bg-[#f7f2ea] px-3 py-1 text-xs font-bold">랜덤 다시 고르기</button></div>
          <div className="flex items-center gap-1">
            <button type="button" aria-label="이전 캐릭터" onClick={() => choose(CREW_ORDER[(CREW_ORDER.indexOf(draft) + CREW_ORDER.length - 1) % CREW_ORDER.length])} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#eadccc] bg-white text-2xl text-[#5a4638]">‹</button>
            <div ref={trackRef} className="grid min-w-0 flex-1 grid-cols-5 items-end gap-1 touch-pan-x" onPointerDown={(event) => { dragStart.current = event.clientX; }} onPointerUp={(event) => { if (dragStart.current != null && Math.abs(event.clientX - dragStart.current) > 35) choose(CREW_ORDER[(CREW_ORDER.indexOf(draft) + (event.clientX < dragStart.current ? 1 : CREW_ORDER.length - 1)) % CREW_ORDER.length]); dragStart.current = null; }} onPointerCancel={() => { dragStart.current = null; }}>
              {[-2, -1, 0, 1, 2].map((offset) => { const id = CREW_ORDER[(CREW_ORDER.indexOf(draft) + offset + CREW_ORDER.length) % CREW_ORDER.length]; const selected = offset === 0; return <button key={`${id}-${offset}`} type="button" onClick={() => choose(id)} aria-pressed={selected} className={`flex min-w-0 flex-col items-center justify-end rounded-2xl border-2 px-1 pt-2 transition-colors duration-300 ${selected ? "rounded-[22px] border-[#ff8a3d] bg-[#fff4e5]" : "border-transparent bg-transparent hover:bg-[#faf8f0]"}`}><CrewAvatar id={id} size={selected ? 100 : 76} fullBody portrait fullBodySrc={CAROUSEL_FULL_BODY[id]} /><span className={`mt-1 block w-full truncate text-center text-xs font-bold leading-tight ${selected ? "text-base" : ""}`}>{CREW[id].name}</span></button>; })}
            </div>
            <button type="button" aria-label="다음 캐릭터" onClick={() => choose(CREW_ORDER[(CREW_ORDER.indexOf(draft) + 1) % CREW_ORDER.length])} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#eadccc] bg-white text-2xl text-[#5a4638]">›</button>
          </div>
          <div className="text-center text-xs text-muted">{CREW_ORDER.indexOf(draft) + 1} / {CREW_ORDER.length}</div>
        </section>
        <div className="grid gap-3 border-t pt-3 sm:grid-cols-2" style={{ borderColor: "#eee5dc" }}>
          <label className="grid gap-2 text-sm font-bold">닉네임<input autoFocus value={name} minLength={PROFILE_NICK_MIN} maxLength={PROFILE_NICK_MAX} onChange={(e) => { setName(e.target.value); setCustomName(e.target.value.trim() !== CREW[draft].name); }} onKeyDown={(e) => e.key === "Enter" && save()} className="min-h-11 min-w-0 rounded-xl border border-[#eadccc] bg-white px-3 font-normal" /></label>
          <label className="grid gap-2 text-sm font-bold"><span className="whitespace-nowrap">학급 코드 <span className="text-xs font-normal text-muted">(선택)</span></span><input value={classCode} maxLength={9} placeholder="6자리 학급 코드" onChange={(e) => setClassCode(e.target.value)} className="min-h-11 min-w-0 rounded-xl border border-[#eadccc] bg-white px-3 font-normal" /></label>
        </div>
        {error && <p role="alert" className="text-xs text-[#c0392b]">{error}</p>}
        <div className="sticky bottom-0 flex justify-end gap-2 border-t bg-[#fffdf8] pt-3" style={{ borderColor: "#eee5dc" }}><button type="button" onClick={close} className="rounded-full bg-[#f1e6d8] px-5 py-2 text-sm font-bold">닫기</button><button type="button" disabled={busy} onClick={save} className="rounded-full bg-[#ff8a3d] px-5 py-2 text-sm font-bold text-white disabled:opacity-60">{busy ? "확인 중…" : "저장하기"}</button></div>
      </div>
    </div>
  );
}
