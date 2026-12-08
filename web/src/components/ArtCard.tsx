// 그림 카드 한 장: 준비된 그림(public/art/<슬롯>.webp)이 있으면 그 그림, 없으면 지금 그림(fallback) 또는 큰 이모지.
// 슬롯 이름 · 넣는 법은 lib/art.ts 와 public/art/README.md.
"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, ZoomIn } from "lucide-react";
import { artSrc } from "@/lib/art";

export default function ArtCard({ slot, fallback, emoji = "🖼️", alt = "", className = "", bg = "#fff3e6", emojiClass = "text-4xl", fit = "contain", zoomable = false }: { slot: string; fallback?: string; emoji?: string; alt?: string; className?: string; bg?: string; emojiClass?: string; fit?: "contain" | "cover"; zoomable?: boolean }) {
  const [broken, setBroken] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const src = (!broken && artSrc(slot)) || fallback;
  useEffect(() => {
    if (!zoomOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setZoomOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [zoomOpen]);

  return (
    <>
      <span className={`relative block overflow-hidden ${className}`} style={{ background: bg }} data-art-slot={slot}>
        {src ? (
          <img src={src} alt={alt} className={`art-img h-full w-full ${fit === "cover" ? "object-cover" : "object-contain"}`} onError={() => setBroken(true)} />
        ) : (
          <span className={`art-img grid h-full w-full place-items-center ${emojiClass}`} role={alt ? "img" : undefined} aria-label={alt || undefined}>
            {emoji}
          </span>
        )}
        {zoomable && src && (
          <button type="button" onClick={() => setZoomOpen(true)} aria-label={`${alt || "그림"} 크게 보기`} className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full bg-black/55 text-white shadow-sm transition hover:bg-black/70">
            <ZoomIn size={18} aria-hidden="true" />
          </button>
        )}
      </span>
      {zoomOpen && src && createPortal(
        <div role="presentation" onClick={() => setZoomOpen(false)} className="fixed inset-0 z-[100] grid place-items-center bg-black/80 p-4">
          <div role="dialog" aria-modal="true" aria-label={`${alt || "그림"} 크게 보기`} className="relative grid max-h-full max-w-full place-items-center">
            <img src={src} alt={alt} onClick={() => setZoomOpen(false)} className="max-h-[calc(100dvh-2rem)] max-w-[calc(100vw-2rem)] cursor-zoom-out object-contain" />
            <button type="button" onClick={() => setZoomOpen(false)} aria-label="크게 보기 닫기" className="absolute -right-2 -top-2 grid h-11 w-11 place-items-center rounded-full bg-white text-[#3b2b24] shadow-lg sm:right-2 sm:top-2">
              <X size={22} aria-hidden="true" />
            </button>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
