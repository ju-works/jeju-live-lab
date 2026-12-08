// 얼굴과 전신 모두 비율을 유지하며 둥근 네모 카드 안에 넣어요.
import { CREW, faceImg, type CrewId } from "@/data/crew";

/** 얼굴 누끼의 투명 여백 차이를 한 곳에서 보정합니다. 새 기준 얼굴(별·한라)을 1로 두고 조정하세요. */
export const FACE_SCALE: Record<CrewId, number> = {
  gyul: 0.94, lighthouse: 0.96, camellia: 0.94, sprout: 0.95, sallang: 0.96, droplet: 0.95,
  sumbi: 0.95, doldol: 0.96, hallasan: 1, cosmos: 0.95, banjjak: 0.95, byeori: 1,
};

export default function CrewAvatar({ id, size = 48, className = "", alt, fullBody = false, portrait = false, fullBodySrc }: { id: CrewId; size?: number; className?: string; alt?: string; fullBody?: boolean; portrait?: boolean; fullBodySrc?: string }) {
  const c = CREW[id];
  return (
    <span
      className={`grid min-h-0 min-w-0 shrink-0 ${portrait ? "place-items-center justify-items-center" : "place-items-end justify-items-center"} ${fullBody && !portrait ? "overflow-visible rounded-none" : portrait ? "overflow-hidden rounded-none" : "overflow-hidden rounded-[30%]"} ${className}`}
      style={{ width: size, height: portrait ? size * 1.4 : size, aspectRatio: portrait ? "auto" : "1 / 1", background: fullBody ? "transparent" : `linear-gradient(180deg, ${c.color}14, ${c.color}2e)`, padding: fullBody ? 0 : Math.max(2, size * 0.06) }}
    >
      <img src={fullBody ? (fullBodySrc ?? c.img) : faceImg(id)} alt={alt ?? c.name} className={`h-full w-full object-contain ${portrait ? "max-h-full max-w-full min-h-0 min-w-0" : "object-bottom"} ${fullBody ? "" : "drop-shadow-[0_2px_3px_rgba(0,0,0,0.12)]"}`} style={fullBody && portrait ? { width: "100%", height: "100%", maxWidth: "100%", maxHeight: "100%", objectFit: "contain" } : fullBody ? undefined : { transform: `scale(${FACE_SCALE[id]})` }} draggable={false} />
    </span>
  );
}
