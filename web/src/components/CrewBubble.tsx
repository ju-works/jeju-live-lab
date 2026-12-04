// 활동에서는 전신, 작은 안내에서는 얼굴을 말풍선에 붙여요.
import { CREW, faceImg, type CrewId } from "@/data/crew";

export default function CrewBubble({ id, lines, size = 72, className = "", face = false }: { id: CrewId; lines?: [string, string]; size?: number; className?: string; face?: boolean }) {
  const c = CREW[id];
  const [a, b] = lines ?? c.lines;
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <img src={face ? faceImg(id) : c.img} alt={c.name} height={size} className="boing w-auto shrink-0 object-contain drop-shadow-[0_4px_6px_rgba(0,0,0,0.12)]" style={{ height: size }} />
      <div className="relative grid rounded-2xl bg-white px-3.5 py-2 shadow-sm before:absolute before:-left-1.5 before:top-1/2 before:h-3 before:w-3 before:-translate-y-1/2 before:rotate-45 before:bg-white">
        <b className="text-xs" style={{ color: c.color }}>{c.name}</b>
        <span className="text-sm font-medium leading-snug">{a}</span>
        <span className="text-sm font-light leading-snug">{b}</span>
      </div>
    </div>
  );
}
