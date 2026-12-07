"use client";

// 탐구 친구(나) 닉네임: 이 기기에만 저장. 학급 닉네임과 같은 검사(전화번호 · 주소 · 이메일 막기), AI 로 보내지 않아요.
import { Pencil } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { nicknameProblem } from "@/lib/classroom";
import { CREW, DEFAULT_MATE, loadMate, MATE_CHANGE, MATE_NAME_KEY, PROFILE_KEY } from "@/data/crew";

export { MATE_NAME_KEY };
export const MATE_NAME_DEFAULT = CREW[DEFAULT_MATE].name;
export const PROFILE_NICK_MIN = 2;
export const PROFILE_NICK_MAX = 6;

export function loadMateName(): string {
  try {
    const profile = JSON.parse(localStorage.getItem(PROFILE_KEY) || "null") as { nickname?: string } | null;
    const saved = profile?.nickname || localStorage.getItem(MATE_NAME_KEY);
    return saved && saved !== "탐험가" ? saved : CREW[loadMate()].name;
  } catch {
    return CREW[DEFAULT_MATE].name;
  }
}

function subscribeMateName(listener: () => void) {
  window.addEventListener("jejulivelab:profile-change", listener);
  window.addEventListener(MATE_CHANGE, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener("jejulivelab:profile-change", listener);
    window.removeEventListener(MATE_CHANGE, listener);
    window.removeEventListener("storage", listener);
  };
}

function getServerMateName(): string | null {
  return null;
}

export function useMateName(): string | null {
  return useSyncExternalStore(subscribeMateName, loadMateName, getServerMateName);
}

export function saveMateName(value: string) {
  const next = value.trim() || loadMateName();
  try {
    localStorage.setItem(MATE_NAME_KEY, next);
    const profile = JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}") as Record<string, unknown>;
    localStorage.setItem(PROFILE_KEY, JSON.stringify({ ...profile, nickname: next }));
    window.dispatchEvent(new Event("jejulivelab:profile-change"));
  } catch {}
}

export default function MateName({ className = "" }: { className?: string }) {
  const name = useMateName();
  const [draft, setDraft] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const editRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (draft === null) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") { setDraft(null); setErr(""); } };
    const onOutside = (event: MouseEvent) => { if (editRef.current && !editRef.current.contains(event.target as Node)) { setDraft(null); setErr(""); } };
    window.addEventListener("keydown", onKey); window.addEventListener("mousedown", onOutside);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("mousedown", onOutside); };
  }, [draft]);

  const save = () => {
    const v = (draft ?? "").trim();
    const problem = v ? (v.length < PROFILE_NICK_MIN || v.length > PROFILE_NICK_MAX ? "닉네임은 2자 이상 6자 이하로 입력해 주세요." : nicknameProblem(v)) : null;
    if (problem) return setErr(problem);
    const next = v || CREW[loadMate()].name;
    saveMateName(next);
    setDraft(null);
    setErr("");
  };

  if (draft === null)
    return (
      <span className={`inline-flex items-center gap-1 ${className}`}>
        <b>{name ?? <span className="invisible">{MATE_NAME_DEFAULT}</span>}</b>
        <button type="button" onClick={() => setDraft(name === null || name === loadMateName() ? "" : name)} aria-label="닉네임 바꾸기" className="squishy grid h-6 w-6 place-items-center rounded-full bg-[#fff3e6] text-[#c0531a]">
          <Pencil size={12} />
        </button>
      </span>
    );
  return (
    <span ref={editRef} className={`grid gap-1 ${className}`}>
      <span className="flex items-center gap-1">
        <input autoFocus value={draft} minLength={PROFILE_NICK_MIN} maxLength={PROFILE_NICK_MAX} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && save()} placeholder="새 닉네임" aria-label="새 닉네임" className="w-28 rounded-full border border-[#f1e6d8] bg-white px-3 py-1 text-sm" />
        <button type="button" onClick={() => { setDraft(null); setErr(""); }} className="rounded-full bg-[#f1e6d8] px-2.5 py-1 text-xs font-bold">취소</button>
        <button type="button" onClick={save} className="rounded-full bg-[#ff8a3d] px-2.5 py-1 text-xs font-bold text-white">
          저장
        </button>
      </span>
      {err && <span className="text-xs text-[#c0392b]">{err}</span>}
    </span>
  );
}
