"use client";

// 모든 화면 공통 메뉴. 넓은 화면은 위쪽 막대, 휴대폰은 아래쪽 탭(엄지로 누르기 쉽게). 인쇄할 때는 숨깁니다.
// 아이 메뉴 6개와 어른 메뉴(자물쇠, 어른 확인 문 뒤)를 나눠서, 아이가 어른 화면을 실수로 누르지 않게 떨어뜨려 둬요.
import { BookOpen, FlaskConical, Lock, Map as MapIcon, NotebookPen, Sparkles, Target, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export const NAV: { href: string; label: string; short: string; icon: LucideIcon }[] = [
  { href: "/map", label: "오늘의 제주", short: "제주", icon: MapIcon },
  { href: "/jeju", label: "제주 자연 도감", short: "도감", icon: BookOpen },
  { href: "/labs", label: "미래 연구소", short: "연구소", icon: FlaskConical },
  { href: "/missions", label: "오늘의 도전", short: "도전", icon: Target },
  { href: "/play", label: "제주 놀이터", short: "놀이터", icon: Sparkles },
  { href: "/diary", label: "나의 탐구 노트", short: "노트", icon: NotebookPen },
];
/** 어른 메뉴: 아이 메뉴와 떨어진 오른쪽 끝, 작은 자물쇠 단추. 들어가면 어른 확인 문(AdultGate)이 먼저 나와요. */
export const ADULT = { href: "/adult", label: "어른 메뉴" };

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export default function SiteNav() {
  const pathname = usePathname() ?? "/";
  // 메인(/ · 예전 /preview)은 자기만의 위쪽 막대를 씁니다. 앱에 끼워 넣는 화면(/embed)도 메뉴 없이.
  if (pathname.startsWith("/preview") || pathname.startsWith("/embed")) return null;
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[#f3e4cf] bg-[#fffaf2]/90 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2">
          <Link href="/" className="flex shrink-0 flex-col gap-0 leading-tight whitespace-nowrap">
            <span className="text-sm font-normal whitespace-nowrap">제주 라이브랩</span>
            <span className="font-bold text-sm tracking-widest text-muted whitespace-nowrap">JEJU LIVE LAB</span>
          </Link>
          <nav aria-label="주 메뉴" className="hidden lg:block">
            <ul className="flex gap-1">
              {NAV.map((item) => {
                const on = isActive(pathname, item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={on ? "page" : undefined}
                      className={`flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-pill px-3.5 py-1.5 text-sm transition ${on ? "bg-[#F6B47F] font-bold text-[#5a2a10] shadow-sm" : "font-medium text-ink hover:bg-[#fff1e4]"}`}
                    >
                      <item.icon size={16} aria-hidden="true" className={on ? "" : "text-[#ff8a3d]"} /> {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <Link
            href={ADULT.href}
            aria-current={isActive(pathname, ADULT.href) || isActive(pathname, "/teacher") ? "page" : undefined}
            className="ml-2 flex min-h-9 shrink-0 items-center gap-1 rounded-full border border-[#d8dcf0] bg-white px-3 py-1 text-xs font-bold text-[#2f3a8f] transition hover:bg-[#eef0f8]"
          >
            <Lock size={12} aria-hidden="true" /> {ADULT.label}
          </Link>
        </div>
      </header>

      <nav aria-label="주 메뉴" className="fixed inset-x-0 bottom-0 z-30 border-t border-[#f3e4cf] bg-[#fffaf2]/95 backdrop-blur lg:hidden print:hidden">
        <ul className="grid grid-cols-6">
          {NAV.map((item) => {
            const on = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={on ? "page" : undefined}
                  className={`flex min-h-12 flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] transition ${on ? "font-bold text-[#e0661a]" : "font-medium text-muted hover:text-ink"}`}
                >
                  <span className={`rounded-full px-2.5 py-0.5 transition ${on ? "bg-[#fff1e4]" : ""}`}>
                    <item.icon size={19} aria-hidden="true" strokeWidth={on ? 2.5 : 2} />
                  </span>
                  {item.short}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
