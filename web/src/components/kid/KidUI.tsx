"use client";

// 어린이 화면 공통 틀 — 새 메인 시안(/preview)과 같은 모양: 아이보리 바탕, 둥근 흰 카드, 감귤 단추, 바람귤.
// KidPage: 넓은 화면은 왼쪽 "나" 칸 + 가운데 내용, 휴대폰은 위에 얇은 "나" 띠.
import { Check, type LucideIcon } from "lucide-react";
import Link from "next/link";
import Mascot from "@/components/Mascot";
import MeSidebar from "./MeSidebar";

export const KID = {
  tangerine: "#ff8a3d",
  orange: "#ff9f2e",
  cream: "#fff4e2",
  peach: "#fff1e4",
  cocoa: "#5a2a10",
  ice: "#f2f7f9",
} as const;

export const BG = "bg-[radial-gradient(circle_at_20%_0%,#fff3dc_0,#fef8ef_35%,#eef6f9_100%)]";

export function KidPage({ children, me = true, wide = false }: { children: React.ReactNode; me?: boolean; wide?: boolean }) {
  return (
    <main className={`min-h-screen ${BG} px-4 py-5 print:bg-none print:p-0`}>
      <div className={`mx-auto grid gap-4 ${wide ? "max-w-7xl" : "max-w-6xl"} ${me ? "lg:grid-cols-[230px_minmax(0,1fr)]" : ""} print:block`}>
        {me && <MeSidebar />}
        <div className="grid min-w-0 content-start gap-4">{children}</div>
      </div>
    </main>
  );
}

export function KidCard({ children, className = "", as: Tag = "section", ...rest }: { children: React.ReactNode; className?: string; as?: "section" | "div" | "article" | "li" } & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag className={`rounded-[28px] bg-white/95 p-4 shadow-[0_8px_30px_rgba(28,35,39,0.08)] ${className}`} {...rest}>
      {children}
    </Tag>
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

/** 화면 머리: 바람귤 한마디 + 제목(선 아이콘 또는 강조 이모지 하나) */
export function PageHead({ emoji, icon, title, sub, say, mood = "hi", right }: { emoji?: string; icon?: LucideIcon; title: string; sub?: string; say: string; mood?: "hi" | "wow" | "think"; right?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-center gap-3 print:hidden">
      <Mascot size={64} mood={mood} spin={false} className="shrink-0" />
      <div className="grid min-w-[200px] flex-1 gap-1">
        <p className="w-fit rounded-2xl rounded-bl-sm bg-[#fff4e2] px-3 py-1 text-sm">{say}</p>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold">
          {icon && <IconDot icon={icon} size={36} />}
          {emoji && <span aria-hidden="true">{emoji}</span>}
          {title}
        </h1>
        {sub && <p className="text-sm text-muted">{sub}</p>}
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
      className={`rounded-full px-4 py-1.5 text-sm font-bold shadow-sm transition ${on ? "text-white" : "bg-white text-ink hover:-translate-y-0.5"}`}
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
    <Link href={href} className={`w-fit rounded-full px-4 py-1.5 text-sm font-bold text-white ${dark ? "bg-[#5a2a10]" : "bg-[#ff8a3d] hover:bg-[#f57a2a]"}`}>
      {children}
    </Link>
  );
}

/** 끝낸 것 도장 */
export function Stamp({ done, small = false }: { done: boolean; small?: boolean }) {
  if (!done) return null;
  return (
    <span className={`inline-flex items-center justify-center rounded-full bg-[#ff8a3d] font-bold text-white ${small ? "h-5 w-5 text-[10px]" : "h-7 w-7 text-xs"}`} title="해 봤어요" aria-label="해 봤어요">
      <Check size={small ? 12 : 16} strokeWidth={3} aria-hidden="true" />
    </span>
  );
}

/** 글자 사이에 넣는 작은 선 아이콘(제목 · 단추 앞) */
export function InlineIcon({ icon: Icon, size = 18, color = KID.tangerine }: { icon: LucideIcon; size?: number; color?: string }) {
  return <Icon size={size} aria-hidden="true" className="mr-1 inline-block shrink-0 -translate-y-px align-middle" style={{ color }} />;
}
