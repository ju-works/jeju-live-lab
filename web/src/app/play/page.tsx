// 놀이 고르기. 유치원부터 할 수 있는 짧은 놀이(5분 안팎), 선생님이 큰 화면에 띄우고 함께 해요.
import Link from "next/link";

const GAMES = [
  {
    href: "/play/windmill",
    emoji: "🌬️",
    title: "후~ 불어서 풍차 돌리기",
    who: "유치원 ~ 2학년 · 5분",
    text: "마이크에 입김을 불어 내 풍차를 돌리고, 오늘 제주 바람으로 도는 풍차와 비교해요.",
    color: "var(--color-energy)",
  },
  {
    href: "/play/iss",
    emoji: "🛰️",
    title: "우주 집 잡기",
    who: "유치원 ~ 5학년 · 5분",
    text: "사람이 사는 우주 집이 제주 하늘을 지나가는 시각을 알아보고, 하늘 지도에서 잡아요.",
    color: "var(--color-space)",
  },
  {
    href: "/diary",
    emoji: "📓",
    title: "나만의 데이터 일기",
    who: "3 ~ 5학년 · 매일 3분",
    text: "매일 오늘의 제주 값을 적고 내일 바람을 예측해요. 일주일이 모이면 그래프로 나만의 규칙을 찾아요.",
    color: "var(--color-sea)",
  },
];

export default function PlayPage() {
  return (
    <main className="mx-auto grid max-w-4xl gap-4 px-4 py-5">
      <header>
        <h1 className="text-2xl font-bold">🎈 놀이</h1>
        <p className="text-sm text-muted">오늘의 실제 제주 데이터로 하는 짧은 놀이예요. 선생님이 큰 화면에 띄우고 함께 해요.</p>
      </header>
      <ul className="grid gap-4 sm:grid-cols-2">
        {GAMES.map((g) => (
          <li key={g.href}>
            <Link href={g.href} className="grid h-full gap-2 rounded-card border border-line bg-surface p-5 transition hover:-translate-y-0.5 hover:shadow-md" style={{ borderTop: `6px solid ${g.color}` }}>
              <p className="text-4xl" aria-hidden="true">{g.emoji}</p>
              <h2 className="text-xl font-bold">{g.title}</h2>
              <p className="text-xs text-muted">{g.who}</p>
              <p>{g.text}</p>
              <p className="text-sm font-bold" style={{ color: g.color }}>놀이 시작 →</p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
