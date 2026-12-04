"use client";

// 바람개비 그림(SVG). spin(라디안/초)을 받아 날개를 돌립니다. 화면 다시 그리기 없이 transform 만 바꿔 가볍습니다.
import { useEffect, useRef } from "react";
import { easeSpin } from "@/lib/play";

export default function Windmill({ spin, color, label, className = "h-56 w-full" }: { spin: number; color: string; label: string; className?: string }) {
  const blades = useRef<SVGGElement>(null);
  const target = useRef(spin);
  useEffect(() => {
    target.current = spin;
  }, [spin]);

  useEffect(() => {
    let angle = 0;
    let speed = 0;
    let last = performance.now();
    let frame = 0;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tick = (t: number) => {
      const dt = Math.min(0.1, (t - last) / 1000);
      last = t;
      speed = easeSpin(speed, target.current * (reduce ? 0.3 : 1), dt);
      angle = (angle + speed * dt) % (Math.PI * 2);
      blades.current?.setAttribute("transform", `rotate(${(angle * 180) / Math.PI} 100 90)`);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <svg viewBox="0 0 200 240" role="img" aria-label={label} className={className}>
      <path d="M96 92 L90 232 L110 232 L104 92 Z" fill="#c9d1d3" />
      <g ref={blades}>
        {[0, 90, 180, 270].map((r) => (
          <path key={r} transform={`rotate(${r} 100 90)`} d="M100 90 L100 22 Q128 40 112 88 Z" fill={color} opacity={r % 180 === 0 ? 1 : 0.75} />
        ))}
        <circle cx="100" cy="90" r="8" fill="#192024" />
      </g>
    </svg>
  );
}
