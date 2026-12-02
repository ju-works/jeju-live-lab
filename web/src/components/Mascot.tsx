// 마스코트 "바람귤" — 제주 감귤(제주) + 머리 위 바람개비 잎(에너지 · 풍력) + 우주 궤도 고리와 별(우주).
// 그림체: 애니메이션 영화 캐릭터처럼 부드러운 입체 명암, 반짝이는 큰 눈과 속눈썹, 둥근 비율. 우리가 직접 그린 그림입니다.
type Mood = "hi" | "wow" | "think";

export default function Mascot({ size = 120, mood = "hi", spin = true, className = "" }: { size?: number; mood?: Mood; spin?: boolean; className?: string }) {
  const id = `m${mood}`; // 같은 화면에 여러 마리여도 그라데이션 이름이 겹치지 않게
  const eyeRy = mood === "wow" ? 24 : 22;
  return (
    <svg viewBox="0 0 200 210" width={size} height={(size * 210) / 200} className={className} role="img" aria-label="제주 라이브랩 마스코트 바람귤">
      <defs>
        <radialGradient id={`${id}-body`} cx="36%" cy="30%" r="78%">
          <stop offset="0" stopColor="#ffe08a" />
          <stop offset="0.35" stopColor="#ffb341" />
          <stop offset="0.78" stopColor="#f2801b" />
          <stop offset="1" stopColor="#c95a0c" />
        </radialGradient>
        <radialGradient id={`${id}-rim`} cx="80%" cy="78%" r="40%">
          <stop offset="0" stopColor="#ffd9a0" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffd9a0" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-iris`} cx="50%" cy="60%" r="60%">
          <stop offset="0" stopColor="#7fd0ff" />
          <stop offset="0.55" stopColor="#3d7fe0" />
          <stop offset="1" stopColor="#1d3a8f" />
        </radialGradient>
        <linearGradient id={`${id}-leaf`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a8ec7c" />
          <stop offset="0.6" stopColor="#4fb84a" />
          <stop offset="1" stopColor="#2a7f35" />
        </linearGradient>
        <linearGradient id={`${id}-ring`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6d7dff" />
          <stop offset="0.5" stopColor="#a9b6ff" />
          <stop offset="1" stopColor="#5262e8" />
        </linearGradient>
        <radialGradient id={`${id}-cheek`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ff6b6b" stopOpacity="0.6" />
          <stop offset="1" stopColor="#ff6b6b" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-star`} cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor="#fff6b0" />
          <stop offset="1" stopColor="#ffc21a" />
        </radialGradient>
      </defs>

      {/* 그림자 */}
      <ellipse cx="100" cy="198" rx="50" ry="8" fill="#1c2327" opacity="0.14" />

      {/* 궤도 고리 뒤쪽 */}
      <path d="M22 150 C 24 130, 178 118, 178 138" fill="none" stroke="#3946c2" strokeWidth="9" strokeLinecap="round" opacity="0.7" />

      {/* 발 */}
      <ellipse cx="80" cy="190" rx="14" ry="8" fill="#d9690f" />
      <ellipse cx="120" cy="190" rx="14" ry="8" fill="#d9690f" />

      {/* 몸 */}
      <path d="M100 52 C 150 52, 170 88, 170 124 C 170 164, 140 188, 100 188 C 60 188, 30 164, 30 124 C 30 88, 50 52, 100 52 Z" fill={`url(#${id}-body)`} />
      <path d="M100 52 C 150 52, 170 88, 170 124 C 170 164, 140 188, 100 188 C 60 188, 30 164, 30 124 C 30 88, 50 52, 100 52 Z" fill={`url(#${id}-rim)`} />
      {/* 귤껍질 오목 점 */}
      {[
        [58, 104], [70, 88], [132, 84], [148, 100], [150, 140], [52, 146], [80, 170], [122, 172], [100, 70], [140, 160],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="1.8" fill="#c96a14" opacity="0.35" />
      ))}
      {/* 큰 빛 반사(광택) */}
      <ellipse cx="68" cy="82" rx="18" ry="9" fill="#fff" opacity="0.6" transform="rotate(-35 68 82)" />
      <circle cx="88" cy="70" r="3.5" fill="#fff" opacity="0.7" />

      {/* 잎 팔 */}
      {mood === "hi" ? (
        <path d="M160 118 C 184 104, 192 80, 180 66 C 166 74, 158 96, 155 112 Z" fill={`url(#${id}-leaf)`} />
      ) : (
        <path d="M164 128 C 186 132, 192 152, 182 162 C 168 158, 160 144, 158 134 Z" fill={`url(#${id}-leaf)`} />
      )}
      <path d="M36 128 C 14 132, 8 152, 18 162 C 32 158, 40 144, 42 134 Z" fill={`url(#${id}-leaf)`} />

      {/* 꼭지 + 바람개비 잎(에너지) */}
      <path d="M95 56 C 94 46, 96 40, 100 36 C 104 40, 106 46, 105 56 Z" fill="#7a4520" />
      <g className={spin ? "origin-[100px_34px] animate-[spin_2.5s_linear_infinite] motion-reduce:animate-none" : ""}>
        {[0, 120, 240].map((a) => (
          <path key={a} d="M100 34 C 86 26, 86 6, 102 2 C 114 10, 110 28, 100 34 Z" fill={`url(#${id}-leaf)`} transform={`rotate(${a} 100 34)`} />
        ))}
        <circle cx="100" cy="34" r="6" fill="#fffbe8" />
        <circle cx="98" cy="32" r="2" fill="#fff" />
      </g>

      {/* 눈 */}
      {mood === "think" ? (
        <>
          <path d="M58 112 q18 -16 36 0" stroke="#3a1d0c" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M106 112 q18 -16 36 0" stroke="#3a1d0c" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M60 106 l-6 -6 M70 101 l-3 -8 M130 101 l3 -8 M140 106 l6 -6" stroke="#3a1d0c" strokeWidth="3" strokeLinecap="round" />
        </>
      ) : (
        <>
          {[76, 124].map((cx, i) => (
            <g key={cx}>
              <ellipse cx={cx} cy="112" rx="19" ry={eyeRy} fill="#fff" />
              <ellipse cx={cx + (i ? -2 : 2)} cy="116" rx="13" ry={eyeRy - 6} fill={`url(#${id}-iris)`} />
              <ellipse cx={cx + (i ? -2 : 2)} cy="118" rx="7" ry={eyeRy - 13} fill="#0d1a40" />
              {/* 눈 속 별 반짝임(우주) */}
              <path d={`M${cx + (i ? -7 : -3)} 104 l2 4.2 4.6 .7 -3.3 3.2 .8 4.6 -4.1 -2.2 -4.1 2.2 .8 -4.6 -3.3 -3.2 4.6 -.7z`} fill="#fff" />
              <circle cx={cx + (i ? 3 : 7)} cy="124" r="2.6" fill="#fff" opacity="0.9" />
              {/* 위 눈꺼풀선 + 속눈썹 */}
              <path d={`M${cx - 20} 106 Q ${cx} ${74 - (mood === "wow" ? 4 : 0)} ${cx + 20} 106`} stroke="#3a1d0c" strokeWidth="4" fill="none" strokeLinecap="round" />
              <path d={i ? `M${cx + 17} 99 l7 -6 M${cx + 20} 104 l8 -2` : `M${cx - 17} 99 l-7 -6 M${cx - 20} 104 l-8 -2`} stroke="#3a1d0c" strokeWidth="3.5" strokeLinecap="round" />
            </g>
          ))}
          {/* 눈썹 */}
          <path d={mood === "wow" ? "M60 82 q14 -10 28 -2" : "M62 86 q12 -6 26 -2"} stroke="#8a4a18" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d={mood === "wow" ? "M112 80 q14 -8 28 2" : "M112 84 q14 -4 26 2"} stroke="#8a4a18" strokeWidth="4" fill="none" strokeLinecap="round" />
        </>
      )}
      {/* 볼 */}
      <ellipse cx="52" cy="140" rx="13" ry="9" fill={`url(#${id}-cheek)`} />
      <ellipse cx="148" cy="140" rx="13" ry="9" fill={`url(#${id}-cheek)`} />
      {/* 입 */}
      {mood === "wow" ? (
        <g>
          <ellipse cx="100" cy="150" rx="9" ry="11" fill="#6e1f0e" />
          <ellipse cx="100" cy="155" rx="6" ry="4" fill="#ff8a7a" />
        </g>
      ) : mood === "think" ? (
        <path d="M90 148 q6 -4 12 0 q5 3 10 -1" stroke="#6e1f0e" strokeWidth="4.5" fill="none" strokeLinecap="round" />
      ) : (
        <g>
          <path d="M82 140 Q100 166 118 140 Q100 148 82 140 Z" fill="#6e1f0e" />
          <path d="M90 150 Q100 160 110 150 Q100 154 90 150 Z" fill="#ff8a7a" />
          <path d="M86 141 Q100 146 114 141" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.9" />
        </g>
      )}

      {/* 궤도 고리 앞쪽 + 별(우주) */}
      <path d="M178 138 C 178 158, 22 170, 22 150" fill="none" stroke={`url(#${id}-ring)`} strokeWidth="9" strokeLinecap="round" />
      <path d="M24 136 l5.4 10.8 12 1.8 -8.7 8.4 2 12 -10.7 -5.6 -10.7 5.6 2 -12 -8.7 -8.4 12 -1.8z" fill={`url(#${id}-star)`} stroke="#e0a200" strokeWidth="1" />
      <circle cx="176" cy="132" r="5" fill="#c9d3ff" />
      <circle cx="174" cy="130" r="1.6" fill="#fff" />
    </svg>
  );
}
