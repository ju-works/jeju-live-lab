"use client";

// 어린이 화면 공통 틀 — 새 메인 시안(/preview)과 같은 모양: 아이보리 바탕, 둥근 흰 카드, 감귤 단추, 바람귤.
// KidPage: 넓은 화면은 왼쪽 "나" 칸 + 가운데 내용, 휴대폰은 위에 얇은 "나" 띠.
import { BookOpen, Check, ChevronLeft, ChevronRight, FlaskConical, Gamepad2, House, NotebookPen, Target, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import CrewAvatar from "@/components/CrewAvatar";
import type { CrewId } from "@/data/crew";
import { BANDS, type Band, contentBandForSelection } from "@/lib/ageBand";
import MeSidebar from "./MeSidebar";

export const KID = {
  tangerine: "#F6B47F",
  orange: "#F6B47F",
  cream: "#fff4e2",
  peach: "#fff1e4",
  cocoa: "#5a2a10",
  ice: "#f2f7f9",
} as const;

export const BG = "bg-[radial-gradient(circle_at_20%_0%,#fff3dc_0,#fef8ef_35%,#eef6f9_100%)]";

export function KidPage({ children, me = true, wide = false }: { children: React.ReactNode; me?: boolean; wide?: boolean }) {
  return (
    <main className={`min-h-screen ${BG} px-4 py-5 print:bg-none print:p-0`}>
      <div className={`mx-auto grid items-start gap-4 ${wide ? "max-w-7xl" : "max-w-6xl"} ${me ? "lg:grid-cols-[230px_minmax(0,1fr)]" : ""} print:block`}>
        {me && <MeSidebar />}
        <div className="grid min-w-0 content-start gap-4">{children}</div>
      </div>
    </main>
  );
}

export function KidCard({ children, className = "", as: Tag = "section", ...rest }: { children: React.ReactNode; className?: string; as?: "section" | "div" | "article" | "li" } & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag className={`rounded-[28px] border border-[#f3e4cf]/60 bg-white p-4 shadow-[0_8px_30px_rgba(28,35,39,0.08)] sm:p-5 ${className}`} {...rest}>
      {children}
    </Tag>
  );
}

export type KidTab = { id: string; label: string; emoji?: string; panel: React.ReactNode };

/**
 * 탭 화면(세로로 길게 내리지 않기): 위에 감귤 탭 단추, 아래엔 고른 칸 하나만 보여요.
 * 다른 탭으로 가도 칸을 지우지 않고 숨기기만 해서, 하던 활동이 그대로 남아요.
 */
export function KidTabs({ tabs, label, value, onChange, initial = 0, activeColors }: { tabs: KidTab[]; label: string; value?: number; onChange?: (i: number) => void; initial?: number; activeColors?: string[] }) {
  const [own, setOwn] = useState(initial);
  const tab = Math.min(value ?? own, tabs.length - 1);
  const pick = (i: number) => (onChange ? onChange(i) : setOwn(i));
  return (
    <>
      <div role="tablist" aria-label={label} className="no-scrollbar flex gap-1 overflow-x-auto rounded-full border border-[#f3e4cf]/70 bg-white p-1 shadow-sm print:hidden">
        {tabs.map((t, i) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === i} onClick={() => pick(i)} style={tab === i && activeColors?.[i] ? { background: activeColors[i] } : undefined} className={`flex min-h-11 min-w-[4.25rem] flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-full px-3 py-2 text-sm font-bold transition ${tab === i ? `${activeColors?.[i] ? "text-white" : "bg-[#F6B47F] text-[#5a2a10]"} shadow-sm` : "text-muted hover:bg-[#fff8ee] hover:text-ink"}`}>
            {t.emoji && <span aria-hidden="true">{t.emoji}</span>} {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t, i) => (
        <div key={t.id} role="tabpanel" aria-label={t.label} className={`min-w-0 content-start gap-4 print:grid ${tab === i ? "grid" : "hidden"}`}>
          {t.panel}
        </div>
      ))}
    </>
  );
}

/** 동그란 선 아이콘(/preview 의 IconDot 과 같은 모양) */
export function IconDot({ icon: Icon, color = KID.tangerine, size = 40 }: { icon: LucideIcon; color?: string; size?: number }) {
  return (
    <span className="grid shrink-0 place-items-center rounded-full" style={{ width: size, height: size, background: `${color}1f`, color }} aria-hidden="true">
      <Icon size={size * 0.5} strokeWidth={2.4} />
    </span>
  );
}

/** 섹션 제목: 굵은 제목 + 세로줄 + 작은 설명(/preview 와 같은 모양) */
export function SectionTitle({ title, sub, right, icon }: { title: string; sub?: string; right?: React.ReactNode; icon?: LucideIcon }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      {icon && <IconDot icon={icon} size={32} />}
      <h2 className="text-lg font-extrabold">{title}</h2>
      {sub && <p className="border-l border-[#f0d9c8] pl-3 text-sm text-muted">{sub}</p>}
      {right && <div className="ml-auto">{right}</div>}
    </div>
  );
}

/** 화면 머리: 탐구 친구 한마디 + 제목(선 아이콘 또는 강조 이모지 하나) */
type PageHeadTheme = "jeju" | "labs" | "missions" | "play" | "diary";
const PAGE_HEAD_THEMES: Record<PageHeadTheme, { icon: LucideIcon; bg: string; color: string }> = {
  jeju: { icon: BookOpen, bg: "#F5F0E4", color: "#806F52" },
  labs: { icon: FlaskConical, bg: "#F0ECFA", color: "#7765A8" },
  missions: { icon: Target, bg: "#FFF0E5", color: "#C87942" },
  play: { icon: Gamepad2, bg: "#EAF5EF", color: "#54836B" },
  diary: { icon: NotebookPen, bg: "#EAF1FA", color: "#5C78A0" },
};
export function PageHead({ emoji, icon, title, sub, say, right, crew, theme }: { emoji?: string; icon?: LucideIcon; title: string; sub?: string; say: string; mood?: "hi" | "wow" | "think"; right?: React.ReactNode; crew?: CrewId | null; theme?: PageHeadTheme }) {
  const mate = crew === null ? null : crew ?? "cosmos";
  const themed = theme ? PAGE_HEAD_THEMES[theme] : null;
  const HeadIcon = themed?.icon;
  return (
    // 폰에서는 낮게(세로로 길어지지 않게): 탐구 친구 작게, 설명은 한 줄로 줄임
    <header className={`flex flex-wrap items-center gap-3 print:hidden ${theme ? "rounded-2xl bg-white p-5 sm:p-6" : ""}`}>
      {themed && HeadIcon ? <span aria-hidden="true" className="shrink-0" style={{ color: themed.color }}><HeadIcon size={25} strokeWidth={1.8} /></span> : mate ? <CrewAvatar id={mate} size={48} className="shrink-0" /> : <span aria-hidden="true" className="h-12 w-12 shrink-0" />}
      <div className={`grid min-w-[200px] flex-1 content-center gap-2 ${theme ? "text-left" : ""}`}>
        {theme && <h1 className="flex items-center gap-2 text-xl font-extrabold sm:text-2xl">{title}</h1>}
        <div className="grid gap-1">
        <h1 className="flex items-center gap-2 text-lg font-bold sm:text-xl">
          {!theme && icon && <IconDot icon={icon} size={30} />}
          {!theme && emoji && <span aria-hidden="true">{emoji}</span>}
          {title}
        </h1>
        {sub && <p className="line-clamp-1 text-sm text-muted sm:line-clamp-none">{sub}</p>}
        <p className={`w-fit rounded-2xl px-3 py-1 text-xs sm:text-sm ${theme ? "bg-transparent px-0 text-[#c87942]" : "bg-[#fff4e2]"}`}>{say}</p>
        </div>
      </div>
      {right}
    </header>
  );
}

/** 둥근 선택 단추(눌린 것은 감귤색) */
export function Pill({ on, onClick, children, color = KID.tangerine, role, ...rest }: { on: boolean; onClick: () => void; children: React.ReactNode; color?: string; role?: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      role={role}
      aria-pressed={role ? undefined : on}
      aria-checked={role === "radio" ? on : undefined}
      onClick={onClick}
      className={`min-h-11 rounded-full px-4 py-1.5 text-sm font-bold shadow-sm transition disabled:pointer-events-none disabled:opacity-40 ${on ? "text-white" : "border border-[#ece2d4] bg-white text-ink hover:-translate-y-0.5 hover:bg-[#fff8ee]"}`}
      style={on ? { background: color } : undefined}
      {...rest}
    >
      {children}
    </button>
  );
}

/** 감귤색 주 단추(링크) */
export function MainLink({ href, children, dark = false }: { href: string; children: React.ReactNode; dark?: boolean }) {
  return (
    <Link href={href} className={`inline-flex min-h-11 w-fit items-center justify-center gap-1.5 rounded-full px-5 py-2 text-sm font-bold shadow-sm transition active:scale-[0.98] ${dark ? "bg-[#5a2a10] text-white hover:bg-[#46200c]" : "bg-[#F6B47F] text-[#5a2a10] hover:bg-[#efb479]"}`}>
      {children}
    </Link>
  );
}

/** 끝낸 것 도장 */
export function Stamp({ done, small = false }: { done: boolean; small?: boolean }) {
  if (!done) return null;
  return (
    <span className={`inline-flex items-center justify-center rounded-full bg-[#F6B47F] font-bold text-[#5a2a10] ${small ? "h-5 w-5 text-[10px]" : "h-7 w-7 text-xs"}`} title="해 봤어요" aria-label="해 봤어요">
      <Check size={small ? 12 : 16} strokeWidth={3} aria-hidden="true" />
    </span>
  );
}

/** 글자 사이에 넣는 작은 선 아이콘(제목 · 단추 앞) */
export function InlineIcon({ icon: Icon, size = 18, color = KID.tangerine }: { icon: LucideIcon; size?: number; color?: string }) {
  return <Icon size={size} aria-hidden="true" className="mr-1 inline-block shrink-0 -translate-y-px align-middle" style={{ color }} />;
}

/**
 * "지금 여기" 막대: 언제든 돌아갈 수 있게 뒤로 · 처음 단추를 늘 보여 주고, 지금 있는 곳을 적어요.
 * (어린이 앱 벤치마킹: 길을 잃지 않게 현 위치를 위에 표시하고, 뒤로가기 · 홈을 항상 노출)
 */
export function WhereBar({ trail, back, big = false }: { trail: { label: string; href?: string; icon?: LucideIcon }[]; back?: string; big?: boolean }) {
  const parent = back ?? [...trail].reverse().find((t) => t.href)?.href ?? "/";
  // big: 저학년 보기 — 단추를 엄지 2~3배 크기로, '처음으로' 글자도 함께
  const btn = big ? "min-h-12 px-3.5 text-base" : "min-h-11 px-3.5"; // 한 줄에 들어가게(세로로 길어지지 않게)
  return (
    <nav aria-label="지금 여기" className={`flex min-w-0 flex-wrap items-center gap-2 print:hidden ${big ? "text-base" : "text-sm"}`}>
      <Link href={parent} className={`flex items-center gap-1 rounded-full border border-[#f1e6d8] bg-white font-bold text-ink shadow-sm transition hover:bg-[#fff3e6] ${btn}`}>
        <ChevronLeft size={big ? 22 : 18} className="text-[#ff8a3d]" aria-hidden="true" /> 뒤로
      </Link>
      {big ? (
        <Link href="/" className={`flex items-center gap-1.5 rounded-full bg-[#F6B47F] font-bold text-[#5a2a10] shadow-sm transition hover:bg-[#efb479] ${btn}`}>
          <House size={20} aria-hidden="true" /> 처음으로
        </Link>
      ) : (
        <Link href="/" aria-label="처음 화면(오늘의 제주)" className="grid h-11 w-11 place-items-center rounded-full border border-[#f1e6d8] bg-white shadow-sm transition hover:bg-[#fff3e6]">
          <House size={18} className="text-[#ff8a3d]" aria-hidden="true" />
        </Link>
      )}
      {trail.length > 0 && <span className={`flex min-w-0 flex-wrap items-center gap-1 rounded-full bg-[#fff3e6] text-muted ${big ? "px-3 py-2" : "px-3 py-1.5"}`}>
        <span className="hidden text-xs font-bold text-[#e8621a] sm:inline">지금 여기</span>
        {trail.map((t, i) => (
          <span key={t.label} className="flex min-w-0 items-center gap-1">
            {i > 0 && <ChevronRight size={14} aria-hidden="true" />}
            {t.icon && <t.icon size={14} aria-hidden="true" />}
            {t.href ? (
              <Link href={t.href} className="truncate underline-offset-2 hover:underline">
                {t.label}
              </Link>
            ) : (
              <b className="truncate text-ink">{t.label}</b>
            )}
          </span>
        ))}
      </span>}
    </nav>
  );
}

/**
 * 연령 보기(모든 어린이 탭 공통 화면 구성안) — 연령 구분은 '유아 · 저학년 · 고학년'(lib/ageBand.ts):
 * - 유아 · 저학년: 큰 위치 막대(뒤로 · 처음으로) → 오늘의 하나(큰 그림 + 말 한 줄 + 큰 시작 단추) → 큰 카드 1~2열.
 *   유아는 같은 틀에서 고르기만(글쓰기 없이), 선생님 · 보호자와 함께.
 * - 고학년(3~5학년, 5학년은 '한 걸음 더'): 탐구 흐름 띠(단계 번호) → 주제별로 묶은 한 줄 목록(번호 · 제목 · 질문 · 오늘 값 · 도장).
 * 고른 연령은 이 기기에만 저장되고, 다른 탭에서도 같은 연령으로 열려요.
 */
export type AgeBand = "kid" | "low" | "high";
const AGE_KEY = "jeju.age.v1";
const LEGACY_AGE_KEY = "jejulivelab.age.v1";
const AGE_CHANGE = "jejulivelab-age";
let selectedAge: Band | null = null;

function isBand(value: string | null): value is Band {
  return BANDS.some(({ id }) => id === value);
}

function readAge(): Band {
  if (selectedAge) return selectedAge;
  try {
    const queryAge = new URLSearchParams(window.location.search).get("age");
    if (isBand(queryAge)) return queryAge;
    const storedAge = localStorage.getItem(AGE_KEY) ?? localStorage.getItem(LEGACY_AGE_KEY);
    return isBand(storedAge) ? storedAge : "all";
  } catch {
    return "all";
  }
}

function subscribeAge(callback: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key && event.key !== AGE_KEY && event.key !== LEGACY_AGE_KEY) return;
    selectedAge = null;
    callback();
  };
  window.addEventListener(AGE_CHANGE, callback);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(AGE_CHANGE, callback);
    window.removeEventListener("storage", onStorage);
  };
}

function persistAge(age: Band) {
  try {
    localStorage.setItem(AGE_KEY, age);
    localStorage.setItem(LEGACY_AGE_KEY, age);
  } catch {}
}

function saveAge(age: Band) {
  selectedAge = age;
  persistAge(age);
  window.dispatchEvent(new Event(AGE_CHANGE));
}

function getServerAge(): Band {
  return "all";
}

export function useAge(): [Band, (b: Band) => void] {
  const age = useSyncExternalStore(subscribeAge, readAge, getServerAge);
  useEffect(() => {
    const queryAge = new URLSearchParams(window.location.search).get("age");
    if (isBand(queryAge)) persistAge(queryAge);
  }, []);
  return [age, saveAge];
}
export function useAgeBand(): [AgeBand, (b: Band) => void] {
  const [age, set] = useAge();
  const content = contentBandForSelection(age);
  return [content === "all" ? "low" : content, set];
}
export function AgeSwitch() {
  const [age, setAge] = useAge();
  return (
    <div role="radiogroup" aria-label="연령 고르기" className="flex w-fit gap-1 rounded-full bg-white p-1 shadow-sm print:hidden">
      {BANDS.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={age === o.id}
          onClick={() => setAge(o.id)}
          className={`grid min-h-11 rounded-full px-4 py-1 text-left leading-tight transition ${age === o.id ? "bg-[#5a2a10] text-white" : "hover:bg-[#fff3e6]"}`}
        >
          <b className="text-sm">{o.label}</b>
          <span className={`hidden text-[11px] sm:block ${age === o.id ? "text-white/80" : "text-muted"}`}>{o.sub}</span>
        </button>
      ))}
    </div>
  );
}

/** 고학년 보기의 탐구 흐름 띠: ① → ② → ③ … 한눈에 */
export function FlowSteps({ steps, title = "탐구 흐름" }: { steps: { label: string; icon: LucideIcon }[]; title?: string }) {
  return (
    <ol aria-label={title} className="flex flex-wrap items-center gap-1.5 text-sm">
      <li className="mr-1 text-xs font-bold text-[#e8621a]">{title}</li>
      {steps.map((s, i) => (
        <li key={s.label} className="flex items-center gap-1.5">
          {i > 0 && <ChevronRight size={14} className="text-[#e0c9b4]" aria-hidden="true" />}
          <span className="flex items-center gap-1.5 rounded-full bg-[#f7f2ea] py-1 pl-1 pr-3 font-bold">
            <span className="grid h-6 w-6 place-items-center rounded-full bg-white text-xs text-[#e8621a]">{i + 1}</span>
            <s.icon size={14} className="text-[#e8621a]" aria-hidden="true" />
            {s.label}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** 탐구 친구 한마디(중간 응원). 기다리게 하지 않도록 움직임 없이 한 줄만. */
export function Cheer({ children, crew }: { children: React.ReactNode; crew?: CrewId }) {
  return (
    <p className="flex items-center gap-2 text-sm font-bold text-[#5a2e14]" role="status">
      <CrewAvatar id={crew ?? "cosmos"} size={36} />
      <span className="rounded-2xl rounded-bl-sm bg-[#fff3e6] px-3 py-1.5">{children}</span>
    </p>
  );
}

/** 로딩 · 오류 · 빈 상태 공통 안내 칸 */
export function StateBox({ kind, title, detail }: { kind: "loading" | "error" | "empty"; title: string; detail?: string }) {
  const tone =
    kind === "error"
      ? "border-[#f3c6b6] bg-[#fff5f2] text-[#7a2e1d]"
      : kind === "empty"
        ? "border-[#ece2d4] bg-[#fffaf2] text-ink"
        : "border-[#f3e4cf] bg-[#fffaf3] text-muted";
  const emoji = kind === "error" ? "⚠️" : kind === "empty" ? "🌱" : "⏳";
  return (
    <div role={kind === "error" ? "alert" : "status"} className={`flex items-start gap-2.5 rounded-2xl border px-3.5 py-3 text-sm ${tone}`}>
      <span aria-hidden="true" className="text-base leading-snug">{emoji}</span>
      <div className="grid gap-0.5">
        <b className="font-bold leading-snug">{title}</b>
        {detail && <span className="text-xs opacity-85">{detail}</span>}
      </div>
    </div>
  );
}
