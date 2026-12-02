// 마스코트 "바람귤" — 제주 감귤(제주) + 머리 위 바람개비 잎(에너지 · 풍력) + 우주 궤도 고리와 별(우주).
// 그림체: 테두리 없이 굵고 단순한 도형, 평평한 두 단계 명암, 큰 눈(플랫 캐릭터 스타일). 우리가 직접 그린 그림입니다.
type Mood = "hi" | "wow" | "think";

const ORANGE = "#ff9a1f";
const ORANGE_DARK = "#e9780c";
const ORANGE_LIGHT = "#ffc15c";
const LEAF = "#5cc43a";
const LEAF_DARK = "#3f9a24";
const RING = "#4b5cf0";
const RING_DARK = "#3442c4";

export default function Mascot({ size = 120, mood = "hi", spin = true, className = "" }: { size?: number; mood?: Mood; spin?: boolean; className?: string }) {
  const eyeY = mood === "wow" ? 98 : 100;
  return (
    <svg viewBox="0 0 200 200" width={size} height={size} className={className} role="img" aria-label="제주 라이브랩 마스코트 바람귤">
      {/* 그림자 */}
      <ellipse cx="100" cy="188" rx="48" ry="7" fill="#1c2327" opacity="0.12" />

      {/* 궤도 고리 뒤쪽 */}
      <path d="M24 156 C 24 140, 176 128, 176 146" fill="none" stroke={RING_DARK} strokeWidth="11" strokeLinecap="round" />

      {/* 발 */}
      <ellipse cx="80" cy="178" rx="15" ry="9" fill={ORANGE_DARK} />
      <ellipse cx="120" cy="178" rx="15" ry="9" fill={ORANGE_DARK} />

      {/* 몸: 둥글고 살짝 넓적한 귤 */}
      <path d="M100 48 C 150 48, 168 82, 168 116 C 168 156, 138 178, 100 178 C 62 178, 32 156, 32 116 C 32 82, 50 48, 100 48 Z" fill={ORANGE} />
      {/* 아래쪽 그늘(평평한 두 단계 명암) */}
      <path d="M34 124 C 40 160, 70 178, 100 178 C 130 178, 160 160, 166 124 C 150 150, 128 160, 100 160 C 72 160, 50 150, 34 124 Z" fill={ORANGE_DARK} />
      {/* 배(밝은 면) */}
      <ellipse cx="100" cy="138" rx="34" ry="26" fill={ORANGE_LIGHT} />
      {/* 빛 반사 */}
      <ellipse cx="66" cy="78" rx="10" ry="6" fill="#fff" opacity="0.55" transform="rotate(-35 66 78)" />

      {/* 날개 같은 잎 팔 */}
      {mood === "hi" ? (
        <path d="M160 108 C 182 96, 188 74, 178 62 C 166 70, 158 88, 154 104 Z" fill={LEAF} />
      ) : (
        <path d="M164 118 C 184 122, 190 140, 182 150 C 170 146, 162 134, 160 124 Z" fill={LEAF} />
      )}
      <path d="M36 118 C 16 122, 10 140, 18 150 C 30 146, 38 134, 40 124 Z" fill={LEAF} />

      {/* 꼭지 + 바람개비 잎(에너지) */}
      <rect x="95" y="34" width="10" height="18" rx="5" fill="#8a5426" />
      <g className={spin ? "origin-[100px_32px] animate-[spin_2.5s_linear_infinite] motion-reduce:animate-none" : ""}>
        {[0, 120, 240].map((a) => (
          <g key={a} transform={`rotate(${a} 100 32)`}>
            <path d="M100 32 C 88 22, 90 4, 104 2 C 112 12, 108 26, 100 32 Z" fill={LEAF} />
            <path d="M100 32 C 104 22, 108 12, 104 2 C 112 12, 108 26, 100 32 Z" fill={LEAF_DARK} />
          </g>
        ))}
        <circle cx="100" cy="32" r="6" fill="#fff" />
      </g>

      {/* 눈: 크고 하얀 눈 + 큰 눈동자 */}
      {mood === "think" ? (
        <>
          <path d="M62 102 q14 -12 28 0" stroke="#3b2414" strokeWidth="7" fill="none" strokeLinecap="round" />
          <path d="M110 102 q14 -12 28 0" stroke="#3b2414" strokeWidth="7" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse cx="76" cy={eyeY} rx="20" ry={mood === "wow" ? 23 : 21} fill="#fff" />
          <ellipse cx="124" cy={eyeY} rx="20" ry={mood === "wow" ? 23 : 21} fill="#fff" />
          <circle cx="80" cy={eyeY + 3} r={mood === "wow" ? 9 : 11} fill="#3b2414" />
          <circle cx="120" cy={eyeY + 3} r={mood === "wow" ? 9 : 11} fill="#3b2414" />
          {/* 눈 속 반짝 별(우주) */}
          <path d={`M84 ${eyeY - 5} l2 4 4.4 .6 -3.2 3 .8 4.4 -4 -2.1 -4 2.1 .8 -4.4 -3.2 -3 4.4 -.6z`} fill="#fff" />
          <path d={`M124 ${eyeY - 5} l2 4 4.4 .6 -3.2 3 .8 4.4 -4 -2.1 -4 2.1 .8 -4.4 -3.2 -3 4.4 -.6z`} fill="#fff" />
        </>
      )}
      {/* 볼 */}
      <ellipse cx="56" cy="126" rx="9" ry="6" fill="#ff6f61" opacity="0.55" />
      <ellipse cx="144" cy="126" rx="9" ry="6" fill="#ff6f61" opacity="0.55" />
      {/* 입 */}
      {mood === "wow" ? (
        <ellipse cx="100" cy="134" rx="9" ry="10" fill="#7a2410" />
      ) : mood === "think" ? (
        <path d="M90 132 q10 -6 20 0" stroke="#7a2410" strokeWidth="6" fill="none" strokeLinecap="round" />
      ) : (
        <path d="M84 126 Q100 148 116 126 Z" fill="#7a2410" />
      )}
      {mood === "hi" && <path d="M92 133 Q100 141 108 133 Q100 137 92 133 Z" fill="#ff8a7a" />}

      {/* 궤도 고리 앞쪽 + 별(우주) */}
      <path d="M176 146 C 176 164, 24 174, 24 156" fill="none" stroke={RING} strokeWidth="11" strokeLinecap="round" />
      <path d="M26 144 l5 10 11 1.6 -8 7.6 1.9 11 -9.9 -5.2 -9.9 5.2 1.9 -11 -8 -7.6 11 -1.6z" fill="#ffd43b" />
      <circle cx="174" cy="140" r="6" fill="#9eb0ff" />
    </svg>
  );
}
