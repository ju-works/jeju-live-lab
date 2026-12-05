"use client";

// "나" 칸 — 어느 메뉴에서나 왼쪽에 붙어 있는 내 자리(초등 학습 서비스의 공통 구성).
// 바람귤 · 내 별명(학급 코드로 들어왔을 때만) · 오늘 날짜 · 이번 달 나의 탐구 · 나의 탐구 노트.
// 모든 값은 이 기기(브라우저)에만 있는 기록이에요. 서버로 보내지 않아요.
import { BookOpen, ChevronRight, NotebookPen, Pencil, Puzzle, Sparkles, Target, type LucideIcon } from "lucide-react";
import Link from "next/link";
import MateName, { loadMateName } from "@/components/kid/MateName";
import { useEffect, useState } from "react";
import CrewAvatar from "@/components/CrewAvatar";
import { CREW, CREW_ORDER, saveMate, type CrewId } from "@/data/crew";
import CrewPicker from "@/components/CrewPicker";
import ProfileEditModal from "@/components/kid/ProfileEditModal";
import { useMate } from "@/hooks/useMate";
import { loadStudent, type StudentClass } from "@/lib/classroom";
import { checkPredictions, loadDiary, type DiaryEntry } from "@/lib/diary";
import { kstDate, pieces, PIECES, stampCount, TOTALS } from "@/lib/progress";
import { useProgress } from "@/hooks/useProgress";

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];

export default function MeSidebar() {
  const p = useProgress();
  const mate = useMate();
  const [profileOpen, setProfileOpen] = useState(false);
  const [student, setStudent] = useState<StudentClass | null>(null);
  const [diary, setDiary] = useState<DiaryEntry[]>([]);
  const [today, setToday] = useState("");
  useEffect(() => {
    // 브라우저에만 있는 값이라 화면이 뜬 뒤에 읽어요.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStudent(loadStudent());
    setDiary(loadDiary());
    const d = new Date();
    const k = kstDate(d);
    setToday(`${Number(k.slice(5, 7))}월 ${Number(k.slice(8, 10))}일 ${WEEK[new Date(`${k}T00:00:00Z`).getUTCDay()]}요일`);
  }, []);
  const checks = checkPredictions(diary);
  const hits = checks.filter((c) => c.hit).length;
  const n = pieces(p);

  const rows: [LucideIcon, string, string][] = [
    [BookOpen, "자연 도감", `${stampCount(p, "chapter")}/${TOTALS.chapter}장`],
    [Target, "도전", `${stampCount(p, "mission")}/${TOTALS.mission}개`],
    [Sparkles, "놀이터", `${stampCount(p, "play")}/${TOTALS.play}개`],
  ];

  return (
    <>
      {/* 휴대폰: 얇은 띠 */}
      <div className="flex items-center gap-3 rounded-[24px] border border-[#f3e4cf]/60 bg-white/95 px-3.5 py-2.5 shadow-[0_8px_30px_rgba(28,35,39,0.08)] lg:hidden print:hidden">
        <button type="button" onClick={() => setProfileOpen(true)} aria-label="캐릭터 설정" className="shrink-0 rounded-full transition active:scale-95"><CrewAvatar id={mate} size={44} /></button>
        <div className="min-w-0 flex-1 text-sm">
          {student ? <b>{student.nickname}</b> : <MateName />}
          <span className="block truncate text-xs text-muted">
            일기 {diary.length}일 · 조각 {n}/{PIECES}
          </span>
        </div>
        <Link href="/treasure" aria-label="내 보물 상자" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#fff3e6] text-base transition hover:bg-[#ffe2cc]">
          🍊
        </Link>
        <Link href="/diary" className="inline-flex min-h-10 shrink-0 items-center rounded-full bg-[#ff8a3d] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#e8621a]">
          탐구 노트
        </Link>
      </div>

      {/* 넓은 화면: 왼쪽 칸 */}
      <aside className="hidden content-start gap-4 lg:grid print:hidden" aria-label="나의 탐구">
        <section className="grid justify-items-center gap-2 rounded-[28px] border border-[#f3e4cf]/60 bg-white/95 p-4 text-center shadow-[0_8px_30px_rgba(28,35,39,0.08)]">
          <button type="button" onClick={() => setProfileOpen(true)} aria-label="캐릭터 설정" className="rounded-full transition hover:scale-105 active:scale-95"><CrewAvatar id={mate} size={96} /></button>
          {student ? (
            <p className="text-sm">
              <b className="text-base">{student.nickname}</b>
              <span className="block text-xs text-muted">{student.name}</span>
            </p>
          ) : (
            <>
            <MateName className="text-base" />
            <Link href="/diary" className="inline-flex min-h-10 items-center rounded-full bg-[#ff9f2e] px-4 py-1.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#e8621a]">
              학급 코드로 들어가기
            </Link>
            </>
          )}
          {today && <p className="text-xs text-muted">오늘은 {today}</p>}
        </section>

        <section className="grid gap-2 rounded-[28px] border border-[#f3e4cf]/60 bg-white/95 p-4 shadow-[0_8px_30px_rgba(28,35,39,0.08)]">
          <h2 className="text-sm font-bold">이번 달 나의 탐구</h2>
          <div className="grid gap-1.5 rounded-2xl bg-[#ffe9e0] p-3 text-sm">
            <p className="flex justify-between">
              데이터 일기 <b>{diary.length}일</b>
            </p>
            <p className="flex justify-between">
              바람 예측 맞힘{" "}
              <b>
                {hits}/{checks.length}
              </b>
            </p>
          </div>
          {rows.map(([Icon, k, v]) => (
            <p key={k} className="flex justify-between px-1 text-sm">
              <span className="flex items-center gap-1.5">
                <Icon size={15} className="text-[#ff8a3d]" aria-hidden="true" /> {k}
              </span>
              <b>{v}</b>
            </p>
          ))}
          <div className="grid gap-1 px-1 pt-1">
            <p className="flex justify-between text-sm">
              <span className="flex items-center gap-1.5">
                <Puzzle size={15} className="text-[#ff8a3d]" aria-hidden="true" /> 제주 미래 조각
              </span>
              <b>
                {n}/{PIECES}
              </b>
            </p>
            <div className="grid grid-cols-6 gap-1" aria-hidden="true">
              {Array.from({ length: PIECES }, (_, i) => (
                <span key={i} className={`h-3 rounded ${i < n ? "bg-[#ff8a3d]" : "bg-[#f1e6d8]"}`} />
              ))}
            </div>
          </div>
        </section>

        <Link href="/diary" className="flex min-h-12 items-center justify-between rounded-[28px] border border-[#f3e4cf]/60 bg-white/95 p-4 font-bold shadow-[0_8px_30px_rgba(28,35,39,0.08)] transition hover:-translate-y-0.5 hover:bg-[#fff8ee]">
          <span className="flex items-center gap-2">
            <NotebookPen size={18} className="text-[#ff8a3d]" aria-hidden="true" /> 나의 탐구 노트
          </span>
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#ff8a3d] text-white" aria-hidden="true">
            <ChevronRight size={18} />
          </span>
        </Link>
        <Link href="/treasure" className="flex min-h-12 items-center justify-between rounded-[28px] border border-[#f3e4cf]/60 bg-white/95 p-4 font-bold shadow-[0_8px_30px_rgba(28,35,39,0.08)] transition hover:-translate-y-0.5 hover:bg-[#fff8ee]">
          <span className="flex items-center gap-2">🍊 내 보물 상자</span>
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#ff8a3d] text-white" aria-hidden="true">
            <ChevronRight size={18} />
          </span>
        </Link>
        <p className="px-2 text-[11px] text-muted">기록은 이 기기에만 저장돼요. 이름 · 사는 곳은 받지 않아요.</p>
      </aside>
      <ProfileEditModal open={profileOpen} onClose={() => setProfileOpen(false)} />
    </>
  );
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function ProfileMatePicker({ mate }: { mate: CrewId }) {
  return (
    <label className="block text-xs text-muted">
      <span className="sr-only">프로필 탐구 친구</span>
      <select value={mate} onChange={(event) => saveMate(event.target.value as CrewId)} className="min-h-8 max-w-full rounded-lg bg-[#fff3e6] px-1.5 text-xs font-bold">
        {CREW_ORDER.map((id) => <option key={id} value={id}>{CREW[id].name}</option>)}
      </select>
    </label>
  );
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function ProfileEditButton({ mate }: { mate: CrewId }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(mate);
  const [name, setName] = useState(loadMateName());
  return <>
    <button type="button" onClick={() => { setDraft(mate); setName(loadMateName()); setOpen(true); }} className="inline-flex items-center gap-1 rounded-full bg-[#fff3e6] px-2.5 py-1 text-xs font-bold text-[#c0531a]">편집 <Pencil size={12} aria-hidden="true" /></button>
    {open && <div className="fixed inset-0 z-50 grid place-items-center bg-black/30 p-4" role="dialog" aria-modal="true" aria-label="프로필 편집">
      <div className="w-full max-w-lg rounded-[28px] bg-[#fffdf8] p-5 shadow-xl">
        <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-extrabold">프로필 편집</h2><button type="button" onClick={() => setOpen(false)} aria-label="닫기">×</button></div>
        <label className="grid gap-1 text-sm font-bold">프로필명<input value={name} maxLength={10} onChange={(e) => setName(e.target.value)} className="rounded-xl border border-[#f1e6d8] px-3 py-2" /></label>
        <p className="mb-1 mt-4 text-sm font-bold">탐구 친구</p><CrewPicker value={draft} onChange={setDraft} />
        <div className="mt-4 flex justify-end gap-2"><button type="button" onClick={() => setOpen(false)} className="rounded-full bg-[#f1e6d8] px-4 py-2 text-sm font-bold">취소</button><button type="button" onClick={() => { saveMate(draft); try { localStorage.setItem("jejulivelab.mateName.v1", name.trim() || "우주"); } catch {} setOpen(false); }} className="rounded-full bg-[#ff8a3d] px-4 py-2 text-sm font-bold text-white">저장</button></div>
      </div>
    </div>}
  </>;
}
