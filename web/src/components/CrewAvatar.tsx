// 탐구 친구 그림 카드: 원으로 자르지 않고 둥근 네모 카드 안에 전신 그림을 통째로 넣어요(새 5종 · 5인방 공통).
import { CREW, type CrewId } from "@/data/crew";

export default function CrewAvatar({ id, size = 48, className = "", alt }: { id: CrewId; size?: number; className?: string; alt?: string }) {
  const c = CREW[id];
  return (
    <span
      className={`grid shrink-0 place-items-end justify-items-center overflow-hidden rounded-[30%] ${className}`}
      style={{ width: size, height: size, background: `linear-gradient(180deg, ${c.color}14, ${c.color}2e)`, padding: Math.max(2, size * 0.06) }}
    >
      <img src={c.img} alt={alt ?? c.name} className="h-full w-full object-contain object-bottom drop-shadow-[0_2px_3px_rgba(0,0,0,0.12)]" draggable={false} />
    </span>
  );
}
