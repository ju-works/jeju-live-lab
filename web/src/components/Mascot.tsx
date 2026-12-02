// 마스코트 "바람귤" — 제주 감귤(제주) + 머리 위 바람개비 잎(에너지 · 풍력) + 몸을 도는 궤도와 별(우주).
// 우리가 직접 그린 그림이라 저작권 걱정이 없습니다. 표정은 mood 로 바꿉니다.
type Mood = "hi" | "wow" | "think";

export default function Mascot({ size = 120, mood = "hi", spin = true, className = "" }: { size?: number; mood?: Mood; spin?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 200 200" width={size} height={size} className={className} role="img" aria-label="제주 라이브랩 마스코트 바람귤">
      <defs>
        <radialGradient id="mg-body" cx="38%" cy="32%" r="75%">
          <stop offset="0" stopColor="#ffd27a" />
          <stop offset="0.55" stopColor="#ffa53a" />
          <stop offset="1" stopColor="#ec7a17" />
        </radialGradient>
        <linearGradient id="mg-leaf" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7fd38a" />
          <stop offset="1" stopColor="#2f9a57" />
        </linearGradient>
        <radialGradient id="mg-cheek" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ff7a6b" stopOpacity="0.75" />
          <stop offset="1" stopColor="#ff7a6b" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 궤도 뒤쪽 */}
      <path d="M20 156 A82 22 -10 0 1 180 128" fill="none" stroke="#3b4bc8" strokeWidth="5" strokeLinecap="round" opacity="0.5" />

      {/* 몸(감귤) */}
      <ellipse cx="100" cy="182" rx="46" ry="7" fill="#1c2327" opacity="0.12" />
      <circle cx="100" cy="116" r="62" fill="url(#mg-body)" />
      {/* 귤껍질 점 */}
      {[
        [70, 92], [86, 80], [128, 84], [140, 104], [64, 122], [138, 134], [76, 150], [122, 156], [100, 72],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="2.2" fill="#fff3d6" opacity="0.55" />
      ))}
      <ellipse cx="78" cy="88" rx="16" ry="9" fill="#fff" opacity="0.35" transform="rotate(-30 78 88)" />

      {/* 꼭지 + 바람개비 잎(에너지) */}
      <rect x="96" y="50" width="8" height="14" rx="3" fill="#7a4b22" />
      <g className={spin ? "origin-[100px_44px] animate-[spin_3s_linear_infinite] motion-reduce:animate-none" : ""}>
        {[0, 120, 240].map((a) => (
          <path key={a} d="M100 44 C 92 30, 96 14, 108 10 C 112 22, 108 36, 100 44 Z" fill="url(#mg-leaf)" stroke="#1f7a43" strokeWidth="1.5" transform={`rotate(${a} 100 44)`} />
        ))}
        <circle cx="100" cy="44" r="5" fill="#fff" stroke="#1f7a43" strokeWidth="2" />
      </g>

      {/* 얼굴 */}
      {mood === "think" ? (
        <>
          <path d="M72 112 q8 -6 16 0" stroke="#2a1d14" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M112 112 q8 -6 16 0" stroke="#2a1d14" strokeWidth="4" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse cx="80" cy="112" rx="9" ry={mood === "wow" ? 12 : 11} fill="#2a1d14" />
          <ellipse cx="120" cy="112" rx="9" ry={mood === "wow" ? 12 : 11} fill="#2a1d14" />
          {/* 눈 속 별(우주) */}
          <path d="M83 106 l1.6 3.2 3.4 .5 -2.5 2.4 .6 3.4 -3.1 -1.6 -3.1 1.6 .6 -3.4 -2.5 -2.4 3.4 -.5z" fill="#fff" />
          <path d="M123 106 l1.6 3.2 3.4 .5 -2.5 2.4 .6 3.4 -3.1 -1.6 -3.1 1.6 .6 -3.4 -2.5 -2.4 3.4 -.5z" fill="#fff" />
          <circle cx="77" cy="117" r="2" fill="#fff" opacity="0.8" />
          <circle cx="117" cy="117" r="2" fill="#fff" opacity="0.8" />
        </>
      )}
      <circle cx="66" cy="132" r="11" fill="url(#mg-cheek)" />
      <circle cx="134" cy="132" r="11" fill="url(#mg-cheek)" />
      {mood === "wow" ? (
        <ellipse cx="100" cy="138" rx="7" ry="8" fill="#7a2e1f" />
      ) : mood === "think" ? (
        <path d="M92 138 h16" stroke="#7a2e1f" strokeWidth="4" strokeLinecap="round" />
      ) : (
        <path d="M88 133 q12 12 24 0" stroke="#7a2e1f" strokeWidth="4" fill="#ff8f7a" strokeLinecap="round" strokeLinejoin="round" />
      )}

      {/* 팔 */}
      {mood === "hi" ? (
        <path d="M156 110 q18 -14 16 -34" stroke="#ec7a17" strokeWidth="9" fill="none" strokeLinecap="round" />
      ) : (
        <path d="M158 122 q12 6 10 18" stroke="#ec7a17" strokeWidth="9" fill="none" strokeLinecap="round" />
      )}
      <path d="M42 122 q-12 6 -10 18" stroke="#ec7a17" strokeWidth="9" fill="none" strokeLinecap="round" />

      {/* 궤도 앞쪽 + 작은 위성 별(우주) */}
      <path d="M180 128 A82 22 -10 0 1 20 156" fill="none" stroke="#3b4bc8" strokeWidth="5" strokeLinecap="round" />
      <g transform="translate(30 158)">
        <path d="M0 -9 l2.6 5.4 5.9 .9 -4.3 4.1 1 5.9 -5.2 -2.8 -5.2 2.8 1 -5.9 -4.3 -4.1 5.9 -.9z" fill="#ffd84a" stroke="#c99400" strokeWidth="1.2" />
      </g>
      <circle cx="172" cy="124" r="4" fill="#9fb0ff" />
    </svg>
  );
}
