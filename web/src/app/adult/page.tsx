"use client";

// 어른 메뉴: 어른 확인을 지나면 선생님 · 보호자 중 고르고 시작해요. 회원가입 없이 고른 역할만 이 기기에 저장해요.
// - 선생님: 학급 코드 만들기 · 관리(/teacher/class), 오늘 데이터 학습지(/teacher)
// - 보호자: 학급 코드 + 아이 별명 + 선생님께 받은 초대 코드로 우리 아이 탐구 노트 보기(/adult/family)
import { ChevronRight, GraduationCap, HeartHandshake, Lock, Printer, School, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { KidCard, KidPage, KidTabs, PageHead, WhereBar } from "@/components/kid/KidUI";
import { loadFamily, loadRole, loadTeacherClasses, saveRole, type AdultRole } from "@/lib/classroom";
import { askAi, type AiAskResult } from "@/lib/api";
import { useNow } from "@/hooks/useNow";
import { loadDiary } from "@/lib/diary";
import { loadPlayLog, stampCount } from "@/lib/progress";
import { useProgress } from "@/hooks/useProgress";

const ROLES: { id: AdultRole; title: string; icon: typeof School; color: string; bg: string; lines: string[]; href: string }[] = [
  {
    id: "teacher",
    title: "선생님으로 시작하기",
    icon: GraduationCap,
    color: "#2f3a8f",
    bg: "#eef0f8",
    lines: ["학급 코드 만들기 · 관리, 우리 반 탐구 노트 모아 보기", "아이마다 보호자 초대 코드 만들기", "오늘 데이터 학습지 · 큰 화면 수업"],
    href: "/teacher/class",
  },
  {
    id: "guardian",
    title: "보호자로 시작하기",
    icon: HeartHandshake,
    color: "#e8621a",
    bg: "#fff3e6",
    lines: ["학급 코드 · 아이 별명 · 초대 코드 입력", "우리 아이가 낸 탐구 노트만 볼 수 있어요", "아이 이름 · 연락처는 받지 않아요"],
    href: "/adult/family",
  },
];

const AI_QUESTIONS = ["아이 눈높이 설명", "탐구 질문 3개", "오늘 관측 팁"];

export default function AdultPage() {
  const router = useRouter();
  const [role, setRole] = useState<AdultRole | null>(null);
  const [summary, setSummary] = useState("");
  const [tab, setTab] = useState(0);
  const [question, setQuestion] = useState("");
  const [place, setPlace] = useState("제주 전체");
  const [ai, setAi] = useState<AiAskResult | null>(null);
  const [asking, setAsking] = useState(false);
  const [notice, setNotice] = useState("");
  const liveNow = useNow();
  const progress = useProgress();

  useEffect(() => {
    // 이 기기에 저장된 역할이라 화면이 뜬 뒤에 읽어요.
    const r = loadRole();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRole(r);
    setTab(r === "guardian" ? 1 : 0);
    if (r === "teacher") setSummary(`이 기기의 학급 ${loadTeacherClasses().length}개`);
    if (r === "guardian") {
      const f = loadFamily();
      setSummary(f ? `${f.name} · ${f.nickname}` : "아직 연결한 아이가 없어요");
    }
  }, []);

  const start = (r: (typeof ROLES)[number]) => {
    saveRole(r.id);
    router.push(r.href);
  };
  const reset = () => {
    saveRole(null);
    setRole(null);
    setSummary("");
  };
  const activeRole = ROLES.find((r) => r.id === role);

  const ask = async (preset?: string) => {
    const q = preset ?? question;
    if (!q.trim()) return;
    setAsking(true);
    try {
      const d = liveNow.status === "ready" ? liveNow.data : null;
      const context = [`선택 장소: ${place}`, `바람: ${d?.layers.coast?.wind ?? "—"} m/s`, `기온: ${d?.layers.coast?.temp ?? "—"}℃`, `하늘: ${d?.layers.coast?.sky_label ?? "—"}`, `물 높이: ${d?.layers.sea?.tide_cm ?? "—"} cm`, `바다 수온: ${d?.layers.sea?.water_temp ?? "—"}℃`, `달 나이: ${d?.layers.sky?.moon_age ?? "—"}일`];
      setAi(await askAi(q, context));
    } catch (error) { setAi({ mode: "rule", answer: error instanceof Error ? error.message : "AI 답을 불러오지 못했어요.", sources: [] }); }
    finally { setAsking(false); }
  };

  const diary = typeof window === "undefined" ? [] : loadDiary();
  const playLog = typeof window === "undefined" ? [] : loadPlayLog();
  const latest = diary[diary.length - 1];
  const activitySummary = latest
    ? `${latest.date} 기록에서 아이는 데이터 일기에 ${latest.sky ? "하늘 관찰" : "제주 데이터 관찰"}을 남겼고${latest.note ? `, “${latest.note}”라는 생각을 적었어요` : " 있어요"}. 바람 예측은 ${latest.predict_wind ? "남겨 두었고" : "아직 없으며"}, 자연 도감 ${stampCount(progress, "chapter")}개와 도전 ${stampCount(progress, "mission")}개, 놀이 ${stampCount(progress, "play")}개를 진행했습니다. ${latest.values.wind != null ? `기록 당시 바람은 ${latest.values.wind} m/s였어요.` : "관측값이 없는 항목은 비워 두었어요."}`
    : `오늘 아이의 데이터 일기 기록은 아직 없어요. 자연 도감 ${stampCount(progress, "chapter")}개, 도전 ${stampCount(progress, "mission")}개, 놀이 ${stampCount(progress, "play")}개를 진행했고, 놀이터 기록은 ${playLog.length}건이에요. 오늘 관찰한 값과 생각을 한 줄 남겨 보면 좋아요.`;

  const copyNotice = async () => {
    try { await navigator.clipboard.writeText(activitySummary); setNotice("클립보드에 복사했어요."); }
    catch { setNotice("복사하지 못했어요. 문장을 길게 눌러 복사해 주세요."); }
  };

  return (
    <KidPage me={false}>
      <WhereBar trail={[{ label: "어른 메뉴", icon: Lock }]} back="/" />
      <PageHead icon={Lock} title="어른 메뉴" sub="역할을 고르면 이 기기에만 저장돼요." say="선생님이세요, 보호자세요?" mood="think" />

      <KidCard className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-extrabold">알림장·활동 요약</h2><button type="button" onClick={() => void copyNotice()} className="min-h-10 rounded-full bg-[#fff3e6] px-4 py-2 text-sm font-bold text-[#a94e16]">클립보드 복사</button></div>
        <p className="text-sm leading-relaxed">{activitySummary}</p>
        {notice && <p role="status" className="text-xs text-muted">{notice}</p>}
      </KidCard>

      {activeRole && (
        <KidCard className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 sm:flex">
          <span className="grid h-10 w-10 place-items-center rounded-full" style={{ background: activeRole.bg, color: activeRole.color }}>
            <activeRole.icon size={20} aria-hidden="true" />
          </span>
          <p className="min-w-0 text-sm sm:flex-1 sm:text-base">
            <b>{activeRole.id === "teacher" ? "선생님" : "보호자"}</b>으로 이용 중이에요 <span className="block truncate text-xs text-muted sm:inline sm:text-sm">{summary}</span>
          </p>
          <Link href={activeRole.href} className="min-h-10 rounded-full px-4 py-2 text-center text-sm font-bold text-white" style={{ background: activeRole.color }}>
            이어서 하기
          </Link>
          <button type="button" onClick={reset} className="min-h-10 rounded-full bg-white px-4 py-2 text-sm font-bold shadow-sm">
            다른 역할
          </button>
        </KidCard>
      )}

      <KidTabs
        label="어른 역할"
        value={tab}
        onChange={setTab}
        tabs={[...ROLES.map((r) => ({
          id: r.id,
          label: r.id === "teacher" ? "선생님" : "보호자",
          emoji: r.id === "teacher" ? "🏫" : "💛",
          panel: (
            <div className="grid gap-3">
            <button
              type="button"
              onClick={() => start(r)}
              className={`grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-[28px] bg-white p-4 text-left shadow-[0_8px_30px_rgba(28,35,39,0.08)] transition hover:-translate-y-0.5 sm:p-5 ${role === r.id ? "ring-[3px]" : ""}`}
              style={role === r.id ? { ["--tw-ring-color" as string]: r.color } : undefined}
            >
              <span className="grid h-12 w-12 place-items-center rounded-full sm:h-14 sm:w-14" style={{ background: r.bg, color: r.color }}>
                <r.icon size={26} aria-hidden="true" />
              </span>
              <b className="text-lg sm:text-xl" style={{ color: r.color }}>
                {r.title}
              </b>
              <ul className="col-span-2 grid gap-1.5 text-sm leading-snug text-muted sm:ml-[4.25rem]">
                {r.lines.map((l) => (
                  <li key={l} className="flex gap-2"><span aria-hidden="true" style={{ color: r.color }}>●</span><span>{l}</span></li>
                ))}
              </ul>
              <span className="col-span-2 mt-1 flex min-h-11 items-center justify-center gap-1 rounded-full px-5 font-bold text-white sm:ml-[4.25rem] sm:w-fit" style={{ background: r.color }}>
                시작하기 <ChevronRight size={18} aria-hidden="true" />
              </span>
            </button>
            {role === "teacher" && r.id === "teacher" && (
              <KidCard className="grid gap-2 sm:grid-cols-2">
                <Link href="/teacher/class" className="flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-[#eef0f8] px-3 py-2 text-center text-sm font-bold text-[#2f3a8f]">
                  <School size={16} aria-hidden="true" /> 학급 코드 · 우리 반 노트
                </Link>
                <Link href="/teacher" className="flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-[#eef0f8] px-3 py-2 text-center text-sm font-bold text-[#2f3a8f]">
                  <Printer size={16} aria-hidden="true" /> 오늘 데이터 학습지 · 큰 화면 수업
                </Link>
              </KidCard>
            )}
            </div>
          ),
        })), { id: "ai", label: "AI 수업·탐구 도우미", emoji: "✨", panel: (
          <KidCard className="grid gap-3">
            <h2 className="flex items-center gap-2 text-lg font-extrabold"><Search size={20} /> AI 수업·탐구 도우미</h2>
            <p className="text-sm text-muted">선택 장소와 현재 관측값을 함께 참고해 답해요. 검색 출처가 있으면 아래에 표시합니다.</p>
            <label className="grid gap-1 text-sm"><span className="font-bold">장소</span><input value={place} onChange={(e) => setPlace(e.target.value)} className="rounded-xl border border-line bg-surface px-3 py-2" placeholder="예: 비자림" /></label>
            <div className="flex flex-wrap gap-2">{AI_QUESTIONS.map((q) => <button key={q} type="button" onClick={() => { setQuestion(q); void ask(q); }} className="min-h-10 rounded-full bg-[#fff3e6] px-3 py-2 text-sm font-bold text-[#a94e16]">{q}</button>)}</div>
            <div className="flex gap-2"><input value={question} onChange={(e) => setQuestion(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void ask(); }} className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3" placeholder="궁금한 점을 적어 주세요" /><button type="button" disabled={asking || !question.trim()} onClick={() => void ask()} className="min-h-11 rounded-full bg-[#2f3a8f] px-4 font-bold text-white disabled:opacity-50">{asking ? "생각 중…" : "질문"}</button></div>
            {ai && <div className="grid gap-2 rounded-2xl bg-[#f7f2ea] p-3 text-sm whitespace-pre-line"><p>{ai.answer}</p>{ai.sources.length > 0 && <ul className="grid gap-1 border-t border-line pt-2 text-xs">{ai.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" className="underline">출처: {s.title}</a></li>)}</ul>}</div>}
          </KidCard>
        ) }]}
      />
    </KidPage>
  );
}
