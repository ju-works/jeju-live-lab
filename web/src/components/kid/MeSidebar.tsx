"use client";

// "나" 칸 — 어느 메뉴에서나 왼쪽에 붙어 있는 내 자리(초등 학습 서비스의 공통 구성).
// 바람귤 · 내 별명(학급 코드로 들어왔을 때만) · 오늘 날짜 · 이번 달 나의 탐구 · 나의 탐구 노트.
// 모든 값은 이 기기(브라우저)에만 있는 기록이에요. 서버로 보내지 않아요.
import { BookOpen, CalendarDays, ChevronRight, Compass, Leaf, Mountain, NotebookPen, Orbit, Pencil, Sparkles, Sun, Target, Waves, Wind, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import MateName, { loadMateName } from "@/components/kid/MateName";
import { useEffect, useMemo, useState } from "react";
import CrewAvatar from "@/components/CrewAvatar";
import { CREW, CREW_ORDER, faceImg, saveMate, type CrewId } from "@/data/crew";
import CrewPicker from "@/components/CrewPicker";
import ProfileEditModal from "@/components/kid/ProfileEditModal";
import { useProfileMate } from "@/hooks/useMate";
import { loadStudent, type StudentClass } from "@/lib/classroom";
import { checkPredictions, loadDiary, type DiaryEntry } from "@/lib/diary";
import { kstDate, stampCount, TOTALS } from "@/lib/progress";
import { useProgress } from "@/hooks/useProgress";
import { buildInterestProfile, INTEREST_FIELDS, INTEREST_RULES, type InterestField } from "@/lib/interest";
import { loadPlayLog, PLAYLOG_KEY, PROGRESS_KEY } from "@/lib/progress";

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];

export default function MeSidebar() {
  const p = useProgress();
  const mate = useProfileMate();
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

  const rows: [LucideIcon, string, string][] = [
    [BookOpen, "자연 도감", `${stampCount(p, "chapter")}/${TOTALS.chapter}장`],
    [Target, "도전", `${stampCount(p, "mission")}/${TOTALS.mission}개`],
    [Sparkles, "놀이터", `${stampCount(p, "play")}/${TOTALS.play}개`],
  ];

  return (
    <>
      {/* 휴대폰: 얇은 띠 */}
      <div className="flex items-center gap-3 rounded-[24px] border border-[#f3e4cf]/60 bg-white px-3.5 py-2.5 shadow-[0_8px_30px_rgba(28,35,39,0.08)] lg:hidden print:hidden">
        <button type="button" onClick={() => setProfileOpen(true)} aria-label="캐릭터 설정" className="shrink-0 rounded-full transition active:scale-95"><ProfileAvatar mate={mate} size={44} /></button>
        <div className="min-w-0 flex-1 text-sm">
          {student ? <b>{student.nickname}</b> : <MateName />}
          <span className="block truncate text-xs text-muted">
            일기 {diary.length}일
          </span>
        </div>
        <Link href="/treasure" aria-label="내 보물 상자" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#fff3e6] text-base transition hover:bg-[#ffe2cc]">
          🍊
        </Link>
        <Link href="/diary" className="inline-flex min-h-10 shrink-0 items-center rounded-full bg-[#F6B47F] px-3.5 py-1.5 text-xs font-bold text-[#5a2a10] shadow-sm transition hover:bg-[#efb479]">
          탐구 노트
        </Link>
      </div>
      <details className="group lg:hidden">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full border border-[#f3e4cf]/60 bg-white px-4 text-sm font-bold shadow-sm [&::-webkit-details-marker]:hidden">
          <Compass size={17} className="text-[#ff8a3d]" aria-hidden="true" />
          탐구 성향 보기
          <ChevronRight size={16} className="ml-auto transition group-open:rotate-90" aria-hidden="true" />
        </summary>
        <div className="mt-2">
          <InterestRadar progress={p} diary={diary} playLog={playLog} onDetails={() => setInterestOpen(true)} />
        </div>
      </details>

      {/* 넓은 화면: 왼쪽 칸 */}
      <aside className="hidden content-start gap-3 lg:grid print:hidden" aria-label="나의 탐구">
        <section className="flex items-center gap-2.5 rounded-[24px] border border-[#f3e4cf]/60 bg-white p-3 shadow-[0_8px_30px_rgba(28,35,39,0.08)]" style={mate ? { background: `linear-gradient(180deg, ${CREW[mate].color}20 0%, #ffffff 62%)` } : undefined}>
          <button type="button" onClick={() => setProfileOpen(true)} aria-label="캐릭터 설정" className="shrink-0 rounded-full transition hover:scale-105 active:scale-95"><ProfileAvatar mate={mate} size={56} /></button>
          <div className="grid min-w-0 flex-1 gap-1">
          {student ? (
            <p className="truncate text-sm">
              <b className="text-base">{student.nickname}</b>
              <span className="ml-1.5 text-xs text-muted">{student.name}</span>
            </p>
          ) : (
            <>
              <div className="flex min-w-0 items-center gap-1"><MateName className="truncate text-base" /></div>
              <Link href="/diary" aria-label="학급 코드로 들어가기" className="inline-flex min-h-7 w-fit items-center gap-1 rounded-full bg-[#F6B47F] px-2.5 py-0.5 text-xs font-bold text-[#5a2a10] shadow-sm transition hover:bg-[#efb479]">
                학급 코드 <ChevronRight size={13} aria-hidden="true" />
              </Link>
            </>
          )}
          {today && <p className="flex items-center gap-1 truncate text-[11px] text-muted"><CalendarDays size={13} className="shrink-0" aria-hidden="true" />오늘은 {today}</p>}
          </div>
        </section>

        <section className="grid gap-1.5 rounded-[24px] border border-[#f3e4cf]/60 bg-white p-3 shadow-[0_8px_30px_rgba(28,35,39,0.08)]">
          <h2 className="text-sm font-bold">이번 달 나의 탐구</h2>
          <div className="grid grid-cols-2 gap-2">
            <div className="grid min-w-0 gap-1 rounded-2xl bg-[#fff0dc] p-2 text-sm"><span className="flex items-center gap-1 whitespace-nowrap"><NotebookPen size={17} className="shrink-0 text-[#e8621a]" aria-hidden="true" />데이터 일기</span><b className="text-xl text-[#e8621a]">{diary.length}일</b></div>
            <div className="grid min-w-0 gap-1 rounded-2xl bg-[#e5f5fa] p-2 text-sm"><span className="flex items-center gap-1 whitespace-nowrap"><Wind size={17} className="shrink-0 text-[#1f8aa6]" aria-hidden="true" />바람 예측</span><b className="text-xl text-[#1f8aa6]">{hits}/{checks.length}</b></div>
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
        </section>

        <InterestRadar progress={p} diary={diary} playLog={playLog} onDetails={() => setInterestOpen(true)} />

        <div className="overflow-hidden rounded-[24px] border border-[#f3e4cf]/60 bg-white shadow-[0_8px_30px_rgba(28,35,39,0.08)]">
        <Link href="/diary" className="flex min-h-11 items-center justify-between px-4 py-2 font-bold transition hover:bg-[#fff8ee]">
          <span className="flex items-center gap-2">
            <NotebookPen size={18} className="text-[#ff8a3d]" aria-hidden="true" /> 나의 탐구 노트
          </span>
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F6B47F] text-[#5a2a10]" aria-hidden="true">
            <ChevronRight size={18} />
          </span>
        </Link>
        <Link href="/treasure" className="flex min-h-11 items-center justify-between border-t border-[#f3e4cf]/60 px-4 py-2 font-bold transition hover:bg-[#fff8ee]">
          <span className="flex items-center gap-2">🍊 내 보물 상자</span>
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F6B47F] text-[#5a2a10]" aria-hidden="true">
            <ChevronRight size={18} />
          </span>
        </Link>
        </div>
        <p className="px-2 text-[11px] text-muted">기록은 이 기기에만 저장돼요. 이름 · 사는 곳은 받지 않아요.</p>
      </aside>
      <ProfileEditModal open={profileOpen} onClose={() => setProfileOpen(false)} />
      <InterestDetails open={interestOpen} onClose={() => setInterestOpen(false)} progress={p} diary={diary} playLog={playLog} />
    </>
  );
}

function ProfileAvatar({ mate, size }: { mate: CrewId | null; size: number }) {
  return mate
    ? <CrewAvatar id={mate} size={size} />
    : <span aria-hidden="true" className="shrink-0 rounded-[30%] bg-[#f7f2ea]" style={{ width: size, height: size }} />;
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
const FIELD_LABEL_LINES: Record<InterestField, string[]> = {
  wind: ["바람"],
  sunlight: ["햇빛"],
  seaWater: ["바다", "물"],
  life: ["생명"],
  nature: ["제주", "자연"],
  space: ["우주"],
};
const RADAR_CENTER = { x: 110, y: 135 };
const RADAR_RADIUS = 74;

function radarPoint(index: number, radius: number) {
  const angle = (-90 + index * 60) * Math.PI / 180;
  return {
    x: RADAR_CENTER.x + Math.cos(angle) * radius,
    y: RADAR_CENTER.y + Math.sin(angle) * radius,
  };
}

function radarPoints(radius: number) {
  return FIELD_ORDER.map((_, index) => {
    const point = radarPoint(index, radius);
    return `${point.x},${point.y}`;
  }).join(" ");
}

function InterestRadar({ progress, diary, playLog, onDetails }: { progress: ReturnType<typeof useProgress>; diary: DiaryEntry[]; playLog: ReturnType<typeof loadPlayLog>; onDetails: () => void }) {
  const profile = useMemo(() => buildInterestProfile(progress, diary, playLog), [progress, diary, playLog]);
  const ranked = FIELD_ORDER.map((field, index) => ({ field, index, score: profile[field] })).sort((a, b) => b.score.normalized - a.score.normalized);
  const top = ranked[0].score.validActivityCount > 0 ? ranked[0].score.normalized : 0;
  const leaders = top ? ranked.filter((item) => item.score.normalized === top && item.score.validActivityCount > 0) : [];
  const representative = leaders.length && leaders.every((item) => item.score.isRepresentative) ? leaders : [];
  const polygon = FIELD_ORDER.map((field, index) => {
    const point = radarPoint(index, RADAR_RADIUS * profile[field].normalized / 100);
    return `${point.x},${point.y}`;
  }).join(" ");
  return <section className="grid gap-2 rounded-[28px] border border-[#f3e4cf]/60 bg-white p-4 shadow-[0_8px_30px_rgba(28,35,39,0.08)]">
    <h2 className="flex items-center gap-2 text-base font-extrabold"><Compass size={20} className="text-[#ff8a3d]" aria-hidden="true" />나의 탐구 성향</h2>
    <p className="text-sm text-muted">나는 무엇을 탐구하는 걸 좋아할까요?</p>
    <svg viewBox="0 0 220 270" preserveAspectRatio="xMidYMid meet" className="mx-auto block h-auto w-full max-w-[238px]" role="img" aria-label="실제 탐구 기록을 반영한 육각형 차트: 바람, 햇빛, 바다와 물, 생명, 제주 자연, 우주">
        <polygon points={radarPoints(RADAR_RADIUS)} fill="none" stroke="#d9cdbd" strokeWidth="1.2" />
        <polygon points={radarPoints(RADAR_RADIUS * 2 / 3)} fill="none" stroke="#d9cdbd" strokeDasharray="3 3" />
        <polygon points={radarPoints(RADAR_RADIUS / 3)} fill="none" stroke="#d9cdbd" strokeDasharray="2 3" />
        {FIELD_ORDER.map((_, index) => {
          const point = radarPoint(index, RADAR_RADIUS);
          return <line key={index} x1={RADAR_CENTER.x} y1={RADAR_CENTER.y} x2={point.x} y2={point.y} stroke="#e9e1d5" strokeDasharray="2 3" />;
        })}
        {top > 0 && <polygon points={polygon} fill={`${leaders.length === 1 ? INTEREST_META[leaders[0].field].color : "#ff8a3d"}30`} stroke={leaders.length === 1 ? INTEREST_META[leaders[0].field].color : "#ff8a3d"} strokeWidth="2" />}
        {FIELD_ORDER.map((field, index) => {
          const { x, y } = radarPoint(index, 106);
          const mate = INTEREST_META[field].crew;
          const horizontal = index === 0 || index === 3;
          return <g key={field} fontWeight="700" fill="#5a5148">
            {horizontal ? (
              <>
                <rect x={x - 39} y={y - 15} width="30" height="30" rx="8" fill={`${INTEREST_META[field].color}20`} />
                <image href={faceImg(mate)} x={x - 37} y={y - 13} width="26" height="26" preserveAspectRatio="xMidYMid meet" />
                <text x={x - 4} y={y + 4} fontSize="12" dominantBaseline="middle">{FIELD_LABEL_LINES[field][0]}</text>
              </>
            ) : (
              <>
                <rect x={x - 15} y={y - 26} width="30" height="30" rx="8" fill={`${INTEREST_META[field].color}20`} />
                <image href={faceImg(mate)} x={x - 13} y={y - 24} width="26" height="26" preserveAspectRatio="xMidYMid meet" />
                <text x={x} y={y + 17} textAnchor="middle" fontSize="11">
                  {FIELD_LABEL_LINES[field].map((line, lineIndex) => <tspan key={line} x={x} dy={lineIndex ? 11 : 0}>{line}</tspan>)}
                </text>
              </>
            )}
          </g>;
        })}
    </svg>
    <div className="rounded-2xl bg-[#fff6e9] p-3 text-center">
      {representative.length ? <div className="flex flex-wrap justify-center gap-1">{representative.map(({ field }) => <span key={field} className="inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-bold" style={{ color: INTEREST_META[field].color }}><CrewAvatar id={INTEREST_META[field].crew} size={22} />{INTEREST_META[field].title}</span>)}</div> : <b className="text-sm">탐구 기록을 더 모아 봐요!</b>}
    </div>
    <button type="button" onClick={onDetails} className="flex items-center justify-center gap-1 whitespace-nowrap rounded-full border border-[#eadccc] px-3 py-2 text-sm font-bold text-[#725246] hover:bg-[#fff8ee]">자세히 보기 · 맞춤 추천 <ChevronRight size={16} /></button>
  </section>;
}

function InterestDetails({ open, onClose, progress, diary, playLog }: { open: boolean; onClose: () => void; progress: ReturnType<typeof useProgress>; diary: DiaryEntry[]; playLog: ReturnType<typeof loadPlayLog> }) {
  const [tab, setTab] = useState<"analysis" | "recommendations">("analysis");
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  const profile = buildInterestProfile(progress, diary, playLog);
  const suggestions = FIELD_ORDER.flatMap((field) => {
    const meta = INTEREST_META[field];
    const id = INTEREST_RULES[field].chapters.find((chapter) => !progress.chapter[chapter]);
    const done = field === "wind" ? !!progress.play.windmill : field === "space" ? !!progress.play.iss : !id;
    return done ? [] : [{ field, ...meta, href: id ? `/jeju/${id}` : meta.href }];
  });
  return <div className="fixed inset-0 z-[70] grid place-items-center bg-black/40 p-4" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section role="dialog" aria-modal="true" aria-labelledby="interest-detail-title" className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-[28px] bg-[#fffdf8] p-4 shadow-xl">
      <header className="flex items-center justify-between"><h2 id="interest-detail-title" className="text-lg font-extrabold">나의 탐구 성향</h2><button type="button" onClick={onClose} aria-label="닫기"><X size={20} /></button></header>
      <div className="my-3 grid grid-cols-2 rounded-full border border-[#eadccc] p-1"><button type="button" onClick={() => setTab("analysis")} className={`rounded-full py-2 text-sm font-bold ${tab === "analysis" ? "bg-[#fff0dc] text-[#a64e20]" : ""}`}>나의 탐구 분석</button><button type="button" onClick={() => setTab("recommendations")} className={`rounded-full py-2 text-sm font-bold ${tab === "recommendations" ? "bg-[#fff0dc] text-[#a64e20]" : ""}`}>맞춤 탐구 추천</button></div>
      {tab === "analysis" ? <><div className="mx-auto grid max-w-sm grid-cols-2 gap-2">{FIELD_ORDER.map((field) => { const score = profile[field]; const meta = INTEREST_META[field]; return <article key={field} className="rounded-xl border border-[#eee5d9] p-2"><div className="flex justify-between whitespace-nowrap text-sm font-bold"><span style={{ color: meta.color }}>{meta.label}</span><span>{score.normalized}%</span></div><p className="mt-1 text-xs text-muted">시스템 {score.systemCount} · 자기 보고 {score.selfReportCount}</p><p className="text-xs text-muted">유효 활동 {score.validActivityCount} · {score.isRepresentative ? "판정 가능" : "기록 부족"}</p></article>; })}</div><p className="mt-3 text-xs text-muted">기록 기반 탐색 요약이며 심리검사나 능력 평가가 아니에요. 실제 체험 여부는 확인하지 않아요.</p></> : <div className="grid gap-2">{suggestions.length ? suggestions.map(({ field, href, label, Icon }) => <Link key={field} href={href} className="flex items-center justify-between rounded-xl border border-[#eee5d9] p-3 hover:bg-[#fff8ee]"><span className="flex items-center gap-2"><Icon size={18} style={{ color: INTEREST_META[field].color }} />{label} 살펴보기</span><ChevronRight size={18} /></Link>) : <p className="p-4 text-center">추천할 미완료 활동이 없어요.</p>}</div>}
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
