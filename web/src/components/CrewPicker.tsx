"use client";

// 탐구 친구 고르기: 한 줄에 구겨 넣지 않고 좌우로 넘기며(터치 스와이프 · 마우스 끌기 · 가로 휠) 골라요.
// 고른 친구는 테두리 · 살짝 커짐으로 표시하고, 가운데로 부드럽게 옮겨요. 아래 줄에 그 친구의 주제가 나와요.
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef } from "react";
import CrewAvatar from "@/components/CrewAvatar";
import { CREW, CREW_ORDER, NEW_CREW, type CrewId } from "@/data/crew";

export default function CrewPicker({ value, onChange, ids = CREW_ORDER }: { value: CrewId; onChange: (id: CrewId) => void; ids?: CrewId[] }) {
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const looped = [...ids, ...ids, ...ids];

  // 고른 친구를 가운데로
  useEffect(() => {
    const el = box.current?.querySelectorAll<HTMLElement>(`[data-crew="${value}"]`)[1];
    const b = box.current;
    if (!el || !b) return;
    b.scrollTo({ left: el.offsetLeft - (b.clientWidth - el.clientWidth) / 2, behavior: "smooth" });
  }, [value]);

  const by = (dir: number) => box.current?.scrollBy({ left: dir * (box.current.clientWidth * 0.7), behavior: "smooth" });

  return (
    <div className="relative min-w-0">
      <div
        ref={box}
        role="radiogroup"
        aria-label="탐구 친구 고르기(좌우로 넘겨 보세요)"
        className="no-scrollbar flex cursor-grab snap-x snap-mandatory gap-2 overflow-x-auto scroll-smooth px-8 py-2 active:cursor-grabbing"
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse" || !box.current) return; // 터치는 브라우저 스와이프 그대로
          drag.current = { x: e.clientX, left: box.current.scrollLeft, moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || !box.current) return;
          const dx = e.clientX - d.x;
          if (Math.abs(dx) > 4) d.moved = true;
          box.current.style.scrollSnapType = "none";
          box.current.scrollLeft = d.left - dx;
        }}
        onPointerUp={() => {
          if (box.current) box.current.style.scrollSnapType = "";
          setTimeout(() => (drag.current = null), 0);
        }}
        onPointerLeave={() => {
          if (box.current) box.current.style.scrollSnapType = "";
          drag.current = null;
        }}
        onScroll={() => {
          const b = box.current;
          if (!b) return;
          const third = b.scrollWidth / 3;
          if (b.scrollLeft < third * 0.5) b.scrollLeft += third;
          else if (b.scrollLeft > third * 1.5) b.scrollLeft -= third;
        }}
        onWheel={(e) => {
          if (!box.current || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
          box.current.scrollLeft += e.deltaY; // 세로 휠도 좌우로
        }}
      >
        {looped.map((id, i) => {
          const on = id === value;
          const c = CREW[id];
          return (
            <button
              key={`${id}-${i}`}
              type="button"
              role="radio"
              aria-checked={on}
              data-crew={id}
              onClick={(e) => {
                if (drag.current?.moved) return e.preventDefault(); // 끌다가 뗀 것은 고르기 아님
                onChange(id);
              }}
              className={`squishy relative grid w-[84px] shrink-0 snap-center justify-items-center gap-1.5 rounded-[20px] px-1.5 pb-2 pt-2.5 transition duration-200 ${on ? "scale-[1.04] bg-white shadow-[0_0_0_3px_var(--c),0_8px_18px_rgba(0,0,0,0.08)]" : "bg-white/60 opacity-80 hover:opacity-100"}`}
              style={{ ["--c" as string]: c.color }}
            >
              <CrewAvatar id={id} size={60} alt="" />
              <b className="whitespace-nowrap text-xs leading-none" style={{ color: on ? c.color : undefined }}>
                {c.name}
              </b>
              {NEW_CREW.includes(id) && <span className="sr-only">새 친구</span>}
            </button>
          );
        })}
      </div>
      <button type="button" aria-label="왼쪽 친구 보기" onClick={() => by(-1)} className="absolute left-0 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow-sm">
        <ChevronLeft size={18} aria-hidden="true" />
      </button>
      <button type="button" aria-label="오른쪽 친구 보기" onClick={() => by(1)} className="absolute right-0 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow-sm">
        <ChevronRight size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
