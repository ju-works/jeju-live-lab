"use client";

import { useCallback, useEffect, useState } from "react";
import CrewAvatar from "@/components/CrewAvatar";
import CrewPicker from "@/components/CrewPicker";
import { CREW, CREW_ORDER, loadMate, MATE_CHANGE, randomCrewId, saveMate, type CrewId } from "@/data/crew";
import { loadMateName, PROFILE_NICK_MAX, PROFILE_NICK_MIN, saveMateName } from "@/components/kid/MateName";
import { nicknameProblem } from "@/lib/classroom";

export default function ProfileEditModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [draft, setDraft] = useState<CrewId>(() => loadMate());
  const [name, setName] = useState(() => loadMateName());
  const [error, setError] = useState("");
  const [introCrew, setIntroCrew] = useState<CrewId>(() => loadMate());
  const choose = (id: CrewId) => {
    if (name === CREW[draft].name) setName(CREW[id].name);
    setDraft(id);
    setError("");
  };
  const close = useCallback(() => { setError(""); onClose(); }, [onClose]);
  useEffect(() => {
    const refresh = () => {
      setDraft(loadMate());
      setIntroCrew(loadMate());
      setName(loadMateName());
      setError("");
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
  const save = () => {
    const next = name.trim();
    const problem = next ? (next.length < PROFILE_NICK_MIN || next.length > PROFILE_NICK_MAX ? "닉네임은 2자 이상 6자 이하로 입력해 주세요." : nicknameProblem(next)) : null;
    if (problem) return setError(problem);
    saveMate(draft);
    saveMateName(next || CREW[draft].name);
    close();
  };
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/35 p-4" role="dialog" aria-modal="true" aria-label="캐릭터 설정" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="grid max-h-[90vh] w-full max-w-xl gap-4 overflow-auto rounded-[28px] bg-[#fffdf8] p-5 shadow-xl">
        <div className="flex items-center justify-between"><h2 className="text-xl font-extrabold">캐릭터 설정</h2><button type="button" onClick={close} aria-label="닫기" className="grid h-10 w-10 place-items-center rounded-full bg-[#f7f2ea] text-xl">×</button></div>
        <div className="flex items-center gap-3 rounded-2xl bg-[#fff3e6] p-3"><CrewAvatar id={draft} size={72} /><div><b className="block text-lg">{CREW[draft].name}</b><span className="text-sm text-muted">{CREW[draft].role}</span></div></div>
        <div><div className="mb-2 flex items-center justify-between"><p className="text-sm font-bold">캐릭터 고르기</p><button type="button" onClick={() => choose(randomCrewId())} className="rounded-full bg-[#f7f2ea] px-3 py-1 text-xs font-bold">랜덤 다시 고르기</button></div><div className="grid grid-cols-4 gap-2 sm:grid-cols-6">{CREW_ORDER.map((id) => <button key={id} type="button" onClick={() => choose(id)} aria-pressed={draft === id} className={`grid justify-items-center gap-1 rounded-2xl p-2 text-xs font-bold ${draft === id ? "bg-white shadow-[0_0_0_3px_#ff8a3d]" : "bg-[#f7f2ea]"}`}><CrewAvatar id={id} size={56} /><span>{CREW[id].name}</span></button>)}</div></div>
        <label className="grid gap-1 text-sm font-bold">닉네임<input autoFocus value={name} minLength={PROFILE_NICK_MIN} maxLength={PROFILE_NICK_MAX} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && save()} className="min-h-11 rounded-xl border border-[#eadccc] bg-white px-3" /></label>
        <div className="grid gap-2"><p className="text-sm font-bold">탐구 친구 소개</p><CrewPicker value={introCrew} onChange={setIntroCrew} /><div className="rounded-2xl bg-[#f7f2ea] p-3 text-sm"><b className="block" style={{ color: CREW[introCrew].color }}>{CREW[introCrew].name} · {CREW[introCrew].role}</b><p>{CREW[introCrew].lines[0]}</p><p>{CREW[introCrew].lines[1]}</p></div></div>
        {error && <p role="alert" className="text-xs text-[#c0392b]">{error}</p>}
        <div className="sticky bottom-0 flex justify-end gap-2 bg-[#fffdf8] py-2"><button type="button" onClick={close} className="rounded-full bg-[#f1e6d8] px-4 py-2 text-sm font-bold">닫기</button><button type="button" onClick={save} className="rounded-full bg-[#ff8a3d] px-5 py-2 text-sm font-bold text-white">저장하기</button></div>
      </div>
    </div>
  );
}
