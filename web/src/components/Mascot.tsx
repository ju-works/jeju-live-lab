// 마스코트: 제주 탐구 5인방 전신 그림(투명 PNG, public/crew). 기본은 대표 친구 뀰.
// 예전 바람귤 그림 자리를 그대로 쓰도록 props(size · mood · spin)는 남겨 두었어요(mood · spin 은 쓰지 않음).
import { CREW, type CrewId } from "@/data/crew";

type Mood = "hi" | "wow" | "think";

export default function Mascot({
  size = 120,
  who = "gyul",
  className = "",
}: {
  size?: number;
  who?: CrewId;
  mood?: Mood;
  spin?: boolean;
  className?: string;
}) {
  const c = CREW[who];
  // 전신 비율 그대로: 높이만 맞추고 너비는 그림 비율대로
  return <img src={c.img} alt={c.name} height={size} className={`w-auto object-contain ${className}`} style={{ height: size }} />;
}
