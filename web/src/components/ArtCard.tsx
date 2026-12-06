// 그림 카드 한 장: 준비된 그림(public/art/<슬롯>.webp)이 있으면 그 그림, 없으면 지금 그림(fallback) 또는 큰 이모지.
// 슬롯 이름 · 넣는 법은 lib/art.ts 와 public/art/README.md.
"use client";
import { useState } from "react";
import { artSrc } from "@/lib/art";

export default function ArtCard({ slot, fallback, emoji = "🖼️", alt = "", className = "", bg = "#fff3e6", emojiClass = "text-4xl", fit = "contain" }: { slot: string; fallback?: string; emoji?: string; alt?: string; className?: string; bg?: string; emojiClass?: string; fit?: "contain" | "cover" }) {
  const [broken, setBroken] = useState(false);
  const src = (!broken && artSrc(slot)) || fallback;
  return (
    <span className={`relative block overflow-hidden ${className}`} style={{ background: bg }} data-art-slot={slot}>
      {src ? (
        <img src={src} alt={alt} className={`art-img h-full w-full ${fit === "cover" ? "object-cover" : "object-contain"}`} onError={() => setBroken(true)} />
      ) : (
        <span className={`art-img grid h-full w-full place-items-center ${emojiClass}`} role={alt ? "img" : undefined} aria-label={alt || undefined}>
          {emoji}
        </span>
      )}
    </span>
  );
}
