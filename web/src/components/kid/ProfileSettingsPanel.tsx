"use client";

import { useEffect, useState } from "react";
import CrewAvatar from "@/components/CrewAvatar";
import { CREW, CREW_ORDER, loadMate, MATE_CHANGE, randomCrewId, saveMate, type CrewId } from "@/data/crew";
import { loadMateName, PROFILE_NICK_MAX, PROFILE_NICK_MIN, saveMateName } from "@/components/kid/MateName";
import { nicknameProblem } from "@/lib/classroom";

export default function ProfileSettingsPanel() {
  const [mate, setMate] = useState<CrewId>(() => loadMate());
  const [name, setName] = useState(() => loadMateName());
  const [error, setError] = useState("");
  useEffect(() => {
    const refresh = () => { setMate(loadMate()); setName(loadMateName()); };
    window.addEventListener(MATE_CHANGE, refresh);
    window.addEventListener("jejulivelab:profile-change", refresh);
    return () => { window.removeEventListener(MATE_CHANGE, refresh); window.removeEventListener("jejulivelab:profile-change", refresh); };
  }, []);
  const save = () => {
    const next = name.trim();
    const problem = next.length < PROFILE_NICK_MIN || next.length > PROFILE_NICK_MAX ? "닉네임은 2자 이상 6자 이하로 입력해 주세요." : nicknameProblem(next);
    if (problem) return setError(problem);
    saveMate(mate);
    saveMateName(next);
    setName(loadMateName());
    setError("");
  };
  const chooseMate = (id: CrewId) => {
    if (name === CREW[mate].name) setName(CREW[id].name);
    setMate(id);
  };
  return <section className="grid gap-3 rounded-[28px] bg-white p-4 shadow-[0_8px_30px_rgba(28,35,39,0.08)]" aria-labelledby="profile-settings-title">
    <div className="flex items-center justify-between"><h2 id="profile-settings-title" className="text-lg font-extrabold">프로필 설정</h2><button type="button" onClick={() => chooseMate(randomCrewId())} className="rounded-full bg-[#fff3e6] px-3 py-1.5 text-xs font-bold text-[#c0531a]">랜덤 다시 고르기</button></div>
    <div className="flex items-center gap-3 rounded-2xl bg-[#fff3e6] p-3"><CrewAvatar id={mate} size={64} /><div><b className="block text-lg">{CREW[mate].name}</b><span className="text-sm text-muted">{CREW[mate].role}</span></div></div>
    <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">{CREW_ORDER.map((id) => <button key={id} type="button" onClick={() => chooseMate(id)} aria-pressed={mate === id} className={`grid justify-items-center gap-1 rounded-2xl p-2 text-xs font-bold ${mate === id ? "bg-white shadow-[0_0_0_3px_#ff8a3d]" : "bg-[#f7f2ea]"}`}><CrewAvatar id={id} size={52} /><span>{CREW[id].name}</span></button>)}</div>
    <label className="grid gap-1 text-sm font-bold">닉네임<input value={name} minLength={PROFILE_NICK_MIN} maxLength={PROFILE_NICK_MAX} onChange={(e) => setName(e.target.value)} className="min-h-11 rounded-xl border border-[#eadccc] bg-white px-3" /></label>
    {error && <p role="alert" className="text-xs text-[#c0392b]">{error}</p>}
    <button type="button" onClick={save} className="min-h-11 rounded-full bg-[#ff8a3d] px-5 py-2 text-sm font-bold text-white">저장하기</button>
  </section>;
}
