"use client";

// "나" 칸 — 어느 메뉴에서나 왼쪽에 붙어 있는 내 자리(초등 학습 서비스의 공통 구성).
// 바람귤 · 내 별명(학급 코드로 들어왔을 때만) · 오늘 날짜 · 이번 달 나의 탐구 · 나의 탐구 노트.
// 모든 값은 이 기기(브라우저)에만 있는 기록이에요. 서버로 보내지 않아요.
import { BookOpen, CalendarDays, ChevronRight, Compass, Leaf, Mountain, NotebookPen, Orbit, Pencil, Puzzle, Sparkles, Sun, Target, Waves, Wind, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import MateName, { loadMateName } from "@/components/kid/MateName";
import { useEffect, useMemo, useState } from "react";
import CrewAvatar from "@/components/CrewAvatar";
import { CREW, CREW_ORDER, saveMate, type CrewId } from "@/data/crew";
import CrewPicker from "@/components/CrewPicker";
import ProfileEditModal from "@/components/kid/ProfileEditModal";
import { useMate } from "@/hooks/useMate";
import { loadStudent, type StudentClass } from "@/lib/classroom";
import { checkPredictions, loadDiary, type DiaryEntry } from "@/lib/diary";
import { kstDate, pieces, PIECES, stampCount, TOTALS } from "@/lib/progress";
import { useProgress } from "@/hooks/useProgress";
import { buildInterestProfile, INTEREST_FIELDS, INTEREST_RULES, type InterestField } from "@/lib/interest";
import { loadPlayLog, PLAYLOG_KEY, PROGRESS_KEY } from "@/lib/progress";

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];

export default function MeSidebar() {
  const p = useProgress();
  const mate = useMate();
  const [profileOpen, setProfileOpen] = useState(false);
  const [student, setStudent] = useState<StudentClass | null>(null);
  const [diary, setDiary] = useState<DiaryEntry[]>([]);
  const [today, setToday] = useState("");
  const [playLog, setPlayLog] = useState<ReturnType<typeof loadPlayLog>>([]);
  const [interestOpen, setInterestOpen] = useState(false);
  useEffect(() => {
    // 브라우저에만 있는 값이라 화면이 뜬 뒤에 읽어요.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStudent(loadStudent());
    setDiary(loadDiary());
    setPlayLog(loadPlayLog());
    const refreshRecords = () => { setDiary(loadDiary()); setPlayLog(loadPlayLog()); };
    const onStorage = (event: StorageEvent) => {
      if ([PROGRESS_KEY, PLAYLOG_KEY, "jll-diary-v1"].includes(event.key ?? "")) refreshRecords();
    };
    window.addEventListener("jejulivelab-progress", refreshRecords);
    window.addEventListener("storage", onStorage);
    const d = new Date();
    const k = kstDate(d);
    setToday(`${Number(k.slice(5, 7))}월 ${Number(k.slice(8, 10))}일 ${WEEK[new Date(`${k}T00:00:00Z`).getUTCDay()]}요일`);
    return () => { window.removeEventListener("jejulivelab-progress", refreshRecords); window.removeEventListener("storage", onStorage); };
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
        <section className="grid justify-items-center gap-2 rounded-[28px] border border-[#f3e4cf]/60 bg-white/95 p-4 text-center shadow-[0_8px_30px_rgba(28,35,39,0.08)]" style={{ background: `linear-gradient(180deg, ${CREW[mate].color}20 0%, rgba(255,255,255,.96) 62%)` }}>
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
          {today && <p className="flex items-center gap-1 text-xs text-muted"><CalendarDays size={14} aria-hidden="true" />오늘은 {today}</p>}
        </section>

        <section className="grid gap-2 rounded-[28px] border border-[#f3e4cf]/60 bg-white/95 p-4 shadow-[0_8px_30px_rgba(28,35,39,0.08)]">
          <h2 className="text-sm font-bold">이번 달 나의 탐구</h2>
          <div className="grid grid-cols-2 gap-2">
            <div className="grid gap-1 rounded-2xl bg-[#fff0dc] p-3 text-sm"><NotebookPen size={21} className="text-[#e8621a]" aria-hidden="true" /><span>데이터 일기</span><b className="text-xl text-[#e8621a]">{diary.length}일</b></div>
            <div className="grid gap-1 rounded-2xl bg-[#e5f5fa] p-3 text-sm"><Wind size={21} className="text-[#1f8aa6]" aria-hidden="true" /><span>바람 예측 맞힘</span><b className="text-xl text-[#1f8aa6]">{hits}/{checks.length}</b></div>
          </div>
          {rows.map(([Icon, k, v]) => (
            <div key={k} className="grid gap-1 px-1 text-sm">
            <p className="flex justify-between">
              <span className="flex items-center gap-1.5">
                <Icon size={15} className="text-[#ff8a3d]" aria-hidden="true" /> {k}
              </span>
              <b>{v}</b>
            </p><span className="h-2 overflow-hidden rounded-full bg-[#eee5d9]"><span className="block h-full rounded-full" style={{ width: `${Math.min(100, (parseInt(v.split("/")[0], 10) / Math.max(1, parseInt(v.split("/")[1], 10))) * 100)}%`, background: k === "놀이터" ? "#9b77d4" : k === "자연 도감" ? "#71b84a" : "#ff8a3d" }} /></span></div>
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
            <div className="grid grid-cols-6 gap-1" aria-label={`제주 미래 조각 ${n}/${PIECES}`}>
              {Array.from({ length: PIECES }, (_, i) => (
                <Puzzle key={i} size={22} className={`rounded-lg p-1 ${i < n ? "bg-[#ffe1ad] text-[#e8621a]" : "bg-[#f1e6d8] text-[#b9ad9f]"}`} aria-hidden="true" />
              ))}
            </div>
          </div>
        </section>

        <InterestRadar progress={p} diary={diary} playLog={playLog} onDetails={() => setInterestOpen(true)} />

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
      <InterestDetails open={interestOpen} onClose={() => setInterestOpen(false)} progress={p} diary={diary} playLog={playLog} />
    </>
  );
}

const INTEREST_META: Record<InterestField, { label: string; title: string; crew: CrewId; href: string; color: string; Icon: LucideIcon }> = {
  wind: { label: "바람", title: "바람 탐험가", crew: "sallang", href: "/play/windmill", color: "#3a9bd5", Icon: Wind },
  sunlight: { label: "햇빛", title: "햇빛 탐험가", crew: "droplet", href: "/labs/energy", color: "#f2a51a", Icon: Sun },
  seaWater: { label: "바다·물", title: "바다 탐험가", crew: "sumbi", href: "/jeju/haenyeo-tide", color: "#2b9db8", Icon: Waves },
  life: { label: "생명", title: "생명 탐험가", crew: "sprout", href: "/jeju/gotjawal", color: "#69a84f", Icon: Leaf },
  nature: { label: "제주 자연", title: "제주 자연 탐험가", crew: "hallasan", href: "/jeju/oreum", color: "#7aab52", Icon: Mountain },
  space: { label: "우주", title: "우주 탐험가", crew: "cosmos", href: "/play/iss", color: "#6553b8", Icon: Orbit },
};
const FIELD_ORDER = INTEREST_FIELDS;

function InterestRadar({ progress, diary, playLog, onDetails }: { progress: ReturnType<typeof useProgress>; diary: DiaryEntry[]; playLog: ReturnType<typeof loadPlayLog>; onDetails: () => void }) {
  const fields = [[Wind, "바람"], [Sun, "햇빛"], [Waves, "바다·물"], [Leaf, "생명"], [Mountain, "제주 자연"], [Orbit, "우주"]] as const;
  const points = "110,22 186,66 186,154 110,198 34,154 34,66";
  const profile = useMemo(() => buildInterestProfile(progress, diary, playLog), [progress, diary, playLog]);
  const ranked = FIELD_ORDER.map((field, index) => ({ field, index, score: profile[field] })).sort((a, b) => b.score.normalized - a.score.normalized);
  const top = ranked[0].score.validActivityCount > 0 ? ranked[0].score.normalized : 0;
  const leaders = top ? ranked.filter((item) => item.score.normalized === top && item.score.validActivityCount > 0) : [];
  const representative = leaders.length && leaders.every((item) => item.score.isRepresentative) ? leaders : [];
  const polygon = FIELD_ORDER.map((field, i) => {
    const angle = (-90 + i * 60) * Math.PI / 180;
    const radius = 88 * profile[field].normalized / 100;
    return `${110 + Math.cos(angle) * radius},${110 + Math.sin(angle) * radius}`;
  }).join(" ");
  const suggestions = (representative.length ? [...representative.map((item) => item.field), ...FIELD_ORDER.filter((field) => !representative.some((item) => item.field === field))] : [...FIELD_ORDER]).flatMap((field) => {
    const meta = INTEREST_META[field];
    const incomplete = field === "wind" ? !progress.play.windmill : field === "space" ? !progress.play.iss : !progress.chapter[INTEREST_RULES[field].chapters[0]];
    return incomplete ? [{ field, ...meta }] : [];
  }).slice(0, 2);
  return <section className="grid gap-2 rounded-[28px] border border-[#f3e4cf]/60 bg-white/95 p-4 shadow-[0_8px_30px_rgba(28,35,39,0.08)]">
    <h2 className="flex items-center gap-2 text-base font-extrabold"><Compass size={20} className="text-[#ff8a3d]" aria-hidden="true" />나의 탐구 성향</h2>
    <p className="text-sm text-muted">나는 무엇을 탐구하는 걸 좋아할까요?</p>
    <div className="relative mx-auto h-64 w-full max-w-[250px]">
      <svg viewBox="0 0 220 220" className="h-full w-full" role="img" aria-label="실제 탐구 기록을 반영한 육각형 차트">
        <polygon points={points} fill="none" stroke="#d9cdbd" strokeWidth="1.2" />
        <polygon points="110,52 160,81 160,139 110,168 60,139 60,81" fill="none" stroke="#d9cdbd" strokeDasharray="3 3" />
        <polygon points="110,82 134,96 134,124 110,138 86,124 86,96" fill="none" stroke="#d9cdbd" strokeDasharray="2 3" />
        {top > 0 && <polygon points={polygon} fill={`${leaders.length === 1 ? INTEREST_META[leaders[0].field].color : "#ff8a3d"}30`} stroke={leaders.length === 1 ? INTEREST_META[leaders[0].field].color : "#ff8a3d"} strokeWidth="2" />}
      </svg>
      {fields.map(([Icon, label], i) => <span key={label} className={`absolute flex items-center gap-1 text-xs font-bold ${i === 0 ? "left-1/2 top-0 -translate-x-1/2" : i === 1 ? "right-0 top-12" : i === 2 ? "right-0 bottom-14" : i === 3 ? "left-1/2 bottom-0 -translate-x-1/2" : i === 4 ? "left-0 bottom-14" : "left-0 top-12"}`}><Icon size={17} className="text-[#55a7bd]" aria-hidden="true" />{label}</span>)}
    </div>
    <div className="rounded-2xl bg-[#fff6e9] p-3 text-center">
      {representative.length ? <div className="mb-2 flex flex-wrap justify-center gap-2">{representative.map(({ field }) => <span key={field} className="inline-flex items-center gap-1 font-bold" style={{ color: INTEREST_META[field].color }}><CrewAvatar id={INTEREST_META[field].crew} size={28} />{INTEREST_META[field].title}</span>)}</div> : null}
      <b>{top && !representative.length ? "탐구 기록을 더 모아 볼까요?" : "나의 관심 분야를 발견해 봐요!"}</b><p className="mt-1 text-xs text-muted">탐구할수록 나만의 관심 지도가 만들어져요.</p>
    </div>
    {suggestions.length ? <div className="grid gap-1">{suggestions.map(({ field, label, href, Icon }) => <Link key={field} href={href} className="flex items-center justify-between rounded-xl border border-[#eee5d9] px-3 py-2 text-sm hover:bg-[#fff8ee]"><span className="flex items-center gap-2"><Icon size={16} style={{ color: INTEREST_META[field].color }} />{label} 탐구 추천</span><ChevronRight size={16} /></Link>)}</div> : <p className="text-center text-xs text-muted">모든 추천 활동을 완료했어요. 다른 분야도 살펴봐요.</p>}
    <button type="button" onClick={onDetails} className="text-sm font-bold text-[#725246] underline underline-offset-2">나의 탐구 성향 자세히 보기</button>
  </section>;
}

function InterestDetails({ open, onClose, progress, diary, playLog }: { open: boolean; onClose: () => void; progress: ReturnType<typeof useProgress>; diary: DiaryEntry[]; playLog: ReturnType<typeof loadPlayLog> }) {
  if (!open) return null;
  const profile = buildInterestProfile(progress, diary, playLog);
  return <div className="fixed inset-0 z-[70] grid place-items-center bg-black/40 p-4" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section role="dialog" aria-modal="true" aria-labelledby="interest-detail-title" className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-[28px] bg-[#fffdf8] p-5 shadow-xl">
      <header className="flex items-center justify-between"><h2 id="interest-detail-title" className="text-lg font-extrabold">나의 탐구 성향 자세히 보기</h2><button type="button" onClick={onClose} aria-label="닫기"><X size={20} /></button></header>
      <p className="my-2 text-sm text-muted">이 기기에 저장된 탐구 기록을 분야별로 모아 보여 줘요. 심리검사나 능력 평가는 아니에요.</p>
      <div className="grid gap-2">{FIELD_ORDER.map((field) => { const score = profile[field]; const meta = INTEREST_META[field]; return <article key={field} className="rounded-xl border border-[#eee5d9] p-3"><div className="flex justify-between font-bold"><span style={{ color: meta.color }}>{meta.label}</span><span>{score.normalized}%</span></div><p className="mt-1 text-xs text-muted">시스템 확인 기록 {score.systemCount}개 · 자기 보고 일기 {score.selfReportCount}개 · 유효 활동 {score.validActivityCount}개</p><p className="text-xs text-muted">점수 {score.raw}/{score.maxRaw} · {score.isRepresentative ? "대표 분야 판단 기준 충족" : "유효 활동 5개 미만으로 판단 보류"}</p></article>; })}</div>
      <p className="mt-3 text-xs text-muted">도감 완료·도전 완료·놀이 결과와 내용이 있는 일기를 사용해요. 메뉴 클릭 및 일기 자동 관측값은 점수에 포함하지 않아요. 실제 체험 여부는 확인하지 않아요.</p>
    </section>
  </div>;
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
