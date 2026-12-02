// 5인방 한 명의 얼굴 배지 + 2줄 말풍선. lines 를 주면 그 말로 바꿔요.
import { CREW, type CrewId } from "@/data/crew";

export default function CrewBubble({ id, lines, size = 72, className = "" }: { id: CrewId; lines?: [string, string]; size?: number; className?: string }) {
  const c = CREW[id];
  const [a, b] = lines ?? c.lines;
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <img src={c.img} alt={c.name} width={size} height={size} className="boing shrink-0 rounded-full shadow-[0_4px_12px_rgba(0,0,0,0.12)]" style={{ width: size, height: size }} />
      <div className="relative grid rounded-2xl bg-white px-3.5 py-2 shadow-sm before:absolute before:-left-1.5 before:top-1/2 before:h-3 before:w-3 before:-translate-y-1/2 before:rotate-45 before:bg-white">
        <b className="text-xs" style={{ color: c.color }}>{c.name}</b>
        <span className="text-sm font-medium leading-snug">{a}</span>
        <span className="text-sm font-light leading-snug">{b}</span>
      </div>
    </div>
  );
}
