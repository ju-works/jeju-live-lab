// 마스코트 "바람귤" — 말랑한 귤 찹쌀떡 같은 작은 아이.
// 머리 위 바람개비 새싹(에너지 · 풍력) + 손에 든 작은 별과 반짝이(우주) + 귤색(제주).
// 그림체: 손그림 같은 가는 테두리, 작은 점 눈, 빗금 볼터치, 파스텔 단색. 우리가 직접 그린 그림입니다.
type Mood = "hi" | "wow" | "think";

const LINE = "#3b2b24";
const BODY = "#ffd9a6";
const BODY_SHADE = "#ffc988";
const LEAF = "#9ed86f";

export default function Mascot({ size = 120, mood = "hi", spin = true, className = "" }: { size?: number; mood?: Mood; spin?: boolean; className?: string }) {
  const stroke = { stroke: LINE, strokeWidth: 3.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 200 200" width={size} height={size} className={className} role="img" aria-label="제주 라이브랩 마스코트 바람귤">
      {/* 그림자 */}
      <ellipse cx="100" cy="182" rx="46" ry="6" fill="#3b2b24" opacity="0.08" />

      {/* 발 */}
      <path d="M72 172 q-2 10 10 10 q10 0 10 -8" fill={BODY} {...stroke} />
      <path d="M108 174 q0 8 10 8 q12 0 10 -10" fill={BODY} {...stroke} />

      {/* 몸: 말랑한 찹쌀떡 모양(살짝 삐뚤게 손그림 느낌) */}
      <path
        d="M100 62 C 142 61, 166 88, 164 124 C 163 158, 136 178, 100 177 C 63 178, 36 158, 36 124 C 35 89, 59 63, 100 62 Z"
        fill={BODY}
        {...stroke}
      />
      {/* 아래쪽 연한 그늘 */}
      <path d="M44 138 C 52 164, 76 174, 100 174 C 126 174, 150 164, 157 138 C 146 156, 126 164, 100 164 C 74 164, 54 156, 44 138 Z" fill={BODY_SHADE} />
      {/* 귤 꼭지 자국 */}
      <path d="M95 66 q5 -3 10 0" fill="none" {...stroke} strokeWidth={2.4} />

      {/* 바람개비 새싹(에너지) */}
      <path d="M100 64 C 99 54, 100 48, 101 42" fill="none" {...stroke} />
      <g className={spin ? "origin-[101px_40px] animate-[spin_3s_linear_infinite] motion-reduce:animate-none" : ""}>
        {[0, 120, 240].map((a) => (
          <path key={a} d="M101 40 C 92 34, 92 22, 102 20 C 108 26, 107 35, 101 40 Z" fill={LEAF} {...stroke} strokeWidth={2.6} transform={`rotate(${a} 101 40)`} />
        ))}
        <circle cx="101" cy="40" r="3" fill="#fff" {...stroke} strokeWidth={2} />
      </g>

      {/* 팔 */}
      {mood === "hi" ? (
        <path d="M152 112 q14 -10 12 -26 q-2 -6 -8 -2 q-6 10 -14 18" fill={BODY} {...stroke} />
      ) : mood === "think" ? (
        <path d="M142 140 q10 -4 8 -16 q-4 -4 -8 0 q-2 6 -8 10" fill={BODY} {...stroke} />
      ) : (
        <path d="M156 118 q14 -2 18 -14 q-2 -6 -8 -4 q-6 8 -14 10" fill={BODY} {...stroke} />
      )}
      <path d="M48 120 q-14 6 -14 18 q4 6 9 2 q4 -8 10 -10" fill={BODY} {...stroke} />

      {/* 눈: 작은 점 눈 + 하이라이트 */}
      {mood === "think" ? (
        <>
          <path d="M70 112 q7 -6 14 0" fill="none" {...stroke} />
          <path d="M116 112 q7 -6 14 0" fill="none" {...stroke} />
        </>
      ) : (
        <>
          <ellipse cx="77" cy="112" rx={mood === "wow" ? 6 : 5} ry={mood === "wow" ? 8 : 7} fill={LINE} />
          <ellipse cx="123" cy="112" rx={mood === "wow" ? 6 : 5} ry={mood === "wow" ? 8 : 7} fill={LINE} />
          <circle cx="79" cy="108.5" r="1.8" fill="#fff" />
          <circle cx="125" cy="108.5" r="1.8" fill="#fff" />
        </>
      )}
      {/* 빗금 볼터치 */}
      <ellipse cx="62" cy="128" rx="11" ry="6.5" fill="#ffb3b3" opacity="0.8" />
      <ellipse cx="138" cy="128" rx="11" ry="6.5" fill="#ffb3b3" opacity="0.8" />
      <path d="M56 131 l4 -6 M61 132 l4 -6 M66 132 l4 -6" stroke="#ef7d7d" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M132 131 l4 -6 M137 132 l4 -6 M142 132 l4 -6" stroke="#ef7d7d" strokeWidth="1.6" strokeLinecap="round" />

      {/* 입 */}
      {mood === "wow" ? (
        <path d="M94 126 q6 12 12 0 q-6 -3 -12 0 Z" fill="#c2453b" {...stroke} strokeWidth={2.6} />
      ) : mood === "think" ? (
        <path d="M95 128 q5 -3 10 0" fill="none" {...stroke} strokeWidth={2.6} />
      ) : (
        <path d="M92 124 q4 5 8 0 q4 5 8 0" fill="none" {...stroke} strokeWidth={2.6} />
      )}

      {/* 손에 든 별(우주) + 반짝이 */}
      {mood === "hi" ? (
        <path d="M164 70 l3.6 7.2 8 1.2 -5.8 5.6 1.4 8 -7.2 -3.8 -7.2 3.8 1.4 -8 -5.8 -5.6 8 -1.2z" fill="#ffe066" {...stroke} strokeWidth={2.4} />
      ) : (
        <path d="M176 92 l3.6 7.2 8 1.2 -5.8 5.6 1.4 8 -7.2 -3.8 -7.2 3.8 1.4 -8 -5.8 -5.6 8 -1.2z" fill="#ffe066" {...stroke} strokeWidth={2.4} />
      )}
      <path d="M40 74 v10 M35 79 h10" stroke="#8fa2ff" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M152 46 v8 M148 50 h8" stroke="#8fa2ff" strokeWidth="2.4" strokeLinecap="round" />
      {mood === "wow" && <path d="M58 88 l-6 -8 M66 82 l-2 -9 M134 82 l2 -9 M142 88 l6 -8" stroke={LINE} strokeWidth="2.4" strokeLinecap="round" />}
      {mood === "think" && <path d="M150 60 q8 -6 14 0 q4 6 -4 10 v4 M160 80 v1" fill="none" stroke={LINE} strokeWidth="2.6" strokeLinecap="round" />}
    </svg>
  );
}
