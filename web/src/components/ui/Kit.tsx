// 글이 많은 화면을 읽기 쉽게 나누는 작은 부품들(참고: 큰 둥근 판 · "제목 | 부제" 머리 · 탭이 달린 카드 3장 · 바람귤 말풍선).
// 색은 우리 색(space · sea · energy · land)만 씁니다.
import type { ReactNode } from "react";
import Mascot from "@/components/Mascot";

export type Tone = "space" | "sea" | "energy" | "land";

const TONE: Record<Tone, { soft: string; tab: string; text: string; strong: string; ring: string }> = {
  space: { soft: "bg-[#eef0fd]", tab: "bg-[#c9d0f7] text-[#1f2f8f]", text: "text-space", strong: "bg-space text-white", ring: "border-[#c9d0f7]" },
  sea: { soft: "bg-[#e8f3f7]", tab: "bg-[#bfdde8] text-[#1c4f66]", text: "text-sea", strong: "bg-sea text-white", ring: "border-[#bfdde8]" },
  energy: { soft: "bg-[#fdf0e6]", tab: "bg-[#f8d3b6] text-[#8a3608]", text: "text-energy", strong: "bg-energy text-white", ring: "border-[#f8d3b6]" },
  land: { soft: "bg-[#ebf3ec]", tab: "bg-[#c5dcc9] text-[#2a4232]", text: "text-land", strong: "bg-land text-white", ring: "border-[#c5dcc9]" },
};

/** 큰 둥근 판. */
export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`grid gap-3 rounded-[24px] bg-surface p-4 shadow-[0_2px_10px_rgba(25,32,36,0.06)] sm:p-5 ${className}`}>{children}</section>;
}

/** "제목 | 부제" 머리. 오른쪽에 칩이나 버튼. */
export function SectionHead({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="flex flex-wrap items-baseline gap-x-2 text-lg font-bold">
        {title}
        {sub && <span className="border-l border-line pl-2 text-sm font-normal text-muted">{sub}</span>}
      </h2>
      {right}
    </div>
  );
}

/** 작은 테두리 칩(예: "1~5학년", "8시간 뒤"). */
export function Chip({ children, tone = "space", solid = false }: { children: ReactNode; tone?: Tone; solid?: boolean }) {
  const t = TONE[tone];
  return <span className={`inline-flex items-center rounded-pill border px-2.5 py-0.5 text-xs font-bold ${solid ? `${t.strong} border-transparent` : `${t.ring} ${t.text} bg-white`}`}>{children}</span>;
}

/** 위에 탭이 달린 카드. featured 는 진한 색 + 흰 글자 + 바람귤이 모서리에서 빼꼼. */
export function TabCard({ tab, tone = "space", featured = false, children, className = "" }: { tab: string; tone?: Tone; featured?: boolean; children: ReactNode; className?: string }) {
  const t = TONE[tone];
  return (
    <div className={`relative grid content-start gap-1.5 overflow-hidden rounded-[20px] p-3 pt-0 ${featured ? `${t.strong} shadow-md` : t.soft} ${className}`}>
      <span className={`-mx-3 mb-1 justify-self-start rounded-br-2xl px-3 py-1 text-xs font-bold ${featured ? "bg-white/20 text-white" : t.tab}`}>{tab}</span>
      {children}
      {featured && (
        <div className="pointer-events-none absolute -bottom-3 -right-2 opacity-95 print:hidden" aria-hidden="true">
          <Mascot size={54} mood="wow" spin={false} />
        </div>
      )}
    </div>
  );
}

/** 바람귤 말풍선 팁. */
export function SpeechTip({ children, mood = "hi" }: { children: ReactNode; mood?: "hi" | "wow" | "think" }) {
  return (
    <div className="flex items-end gap-2">
      <Mascot size={46} mood={mood} spin={false} className="shrink-0 print:hidden" />
      <div className="relative flex-1 rounded-2xl border-2 border-[#ffd9a8] bg-[#fff8ee] px-3 py-2 text-sm leading-relaxed before:absolute before:-left-2 before:bottom-3 before:h-3 before:w-3 before:rotate-45 before:border-b-2 before:border-l-2 before:border-[#ffd9a8] before:bg-[#fff8ee]">
        {children}
      </div>
    </div>
  );
}

/** 출처 한 줄. */
export function Source({ children }: { children: ReactNode }) {
  return <p className="text-[11px] leading-snug text-muted">{children}</p>;
}

/** 위에 붙는 탭 막대: 길게 내리지 않고 화면을 바꿔 봐요. */
export function Tabs<T extends string>({ items, value, onChange }: { items: { id: T; label: string; off?: boolean }[]; value: T; onChange: (id: T) => void }) {
  return (
    <div role="tablist" className="sticky top-[62px] z-20 -mx-1 flex gap-1.5 overflow-x-auto rounded-pill bg-surface/95 p-1.5 shadow-[0_2px_10px_rgba(25,32,36,0.08)] backdrop-blur print:hidden">
      {items.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={value === t.id}
          disabled={t.off}
          onClick={() => {
            onChange(t.id);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className={`shrink-0 rounded-pill px-3.5 py-2 text-sm font-bold transition disabled:opacity-35 ${value === t.id ? "bg-space text-white shadow" : "text-ink hover:bg-mist"}`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
