// 얼굴과 전신 모두 비율을 유지하며 둥근 네모 카드 안에 넣어요.
import { CREW, faceImg, type CrewId } from "@/data/crew";

export default function CrewAvatar({ id, size = 48, className = "", alt, fullBody = false }: { id: CrewId; size?: number; className?: string; alt?: string; fullBody?: boolean }) {
  const c = CREW[id];
  return (
    <span
      className={`grid shrink-0 place-items-end justify-items-center overflow-hidden rounded-[30%] ${className}`}
      style={{ width: size, height: size, background: `linear-gradient(180deg, ${c.color}14, ${c.color}2e)`, padding: Math.max(2, size * 0.06) }}
    >
      <img src={fullBody ? c.img : faceImg(id)} alt={alt ?? c.name} className="h-full w-full object-contain object-bottom drop-shadow-[0_2px_3px_rgba(0,0,0,0.12)]" draggable={false} />
    </span>
  );
}
