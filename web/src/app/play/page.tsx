"use client";

// 놀이 — 바람귤이 오늘 데이터로 놀이 하나를 추천하고, 아래는 그림이 큰 놀이 타일.
// "내가 모은 제주 미래 조각": 포인트 · 상점 없이, 교과서 · 미션 · 놀이를 하나 해 볼 때마다 조각 한 칸(이 기기에만 저장).
import Link from "next/link";
import Mascot from "@/components/Mascot";
import { KidCard, KidPage, PageHead, Stamp } from "@/components/kid/KidUI";
import { useNow } from "@/hooks/useNow";
import { useProgress } from "@/hooks/useProgress";
import { num } from "@/lib/format";
import { pieces, PIECES } from "@/lib/progress";

const GAMES = [
  {
    id: "windmill",
    href: "/play/windmill",
    emoji: "🌬️",
    title: "후~ 불어서 풍차 돌리기",
    who: "유치원 ~ 2학년",
    minutes: 5,
    text: "마이크에 입김을 불어 내 풍차를 돌리고, 오늘 제주 바람으로 도는 풍차와 비교해요.",
    bg: "#e3f4ea",
    color: "#2f9a57",
  },
  {
    id: "iss",
    href: "/play/iss",
    emoji: "🛰️",
    title: "우주 집 잡기",
    who: "유치원 ~ 5학년",
    minutes: 5,
    text: "사람이 사는 우주 집이 제주 하늘을 지나가는 시각을 알아보고, 하늘 지도에서 잡아요.",
    bg: "#e6e8fb",
    color: "#3b4bc8",
  },
] as const;

export default function PlayPage() {
  const now = useNow();
  const data = now.status === "ready" ? now.data : null;
  const p = useProgress();
  const wind = data?.layers.coast?.wind ?? null;
  // 바람이 3 m/s 넘으면 풍차, 아니면 우주 집(바람 값이 없으면 추천하지 않음)
  const pick = wind == null ? null : wind >= 3 ? GAMES[0] : GAMES[1];
  const n = pieces(p);

  return (
    <KidPage>
      <PageHead emoji="🎈" title="바람귤 놀이터" sub="오늘의 실제 제주 데이터로 하는 짧은 놀이예요. 선생님이 큰 화면에 띄우고 함께 해요." say="몸으로 해 보면 더 잘 기억나!" mood="wow" />

      {pick && (
        <Link href={pick.href} className="flex flex-wrap items-center gap-4 rounded-[28px] p-4 shadow-[0_8px_30px_rgba(28,35,39,0.08)] transition hover:-translate-y-0.5" style={{ background: pick.bg }}>
          <Mascot size={72} mood="wow" spin={pick.id === "windmill"} />
          <span className="grid min-w-0 flex-1 gap-0.5">
            <span className="text-xs font-bold" style={{ color: pick.color }}>
              🍊 바람귤의 오늘 추천
            </span>
            <b className="text-lg">
              {pick.id === "windmill" ? `지금 제주 바람 ${num(wind, " m/s")}! 풍차 놀이 딱 좋은 날이야.` : `지금 바람은 ${num(wind, " m/s")}로 잔잔해. 오늘은 우주 집을 잡아 볼까?`}
            </b>
          </span>
          <span className="rounded-full px-4 py-1.5 text-sm font-bold text-white" style={{ background: pick.color }}>
            {pick.title} →
          </span>
        </Link>
      )}

      <ul className="grid gap-4 sm:grid-cols-2">
        {GAMES.map((g) => (
          <li key={g.id}>
            <Link href={g.href} className="grid h-full overflow-hidden rounded-[28px] bg-white shadow-[0_8px_30px_rgba(28,35,39,0.08)] transition hover:-translate-y-1">
              <span className="relative flex h-40 items-center justify-center text-7xl" style={{ background: g.bg }} aria-hidden="true">
                {g.emoji}
                <span className="absolute right-3 top-3">
                  <Stamp done={!!p.play[g.id]} />
                </span>
              </span>
              <span className="grid gap-2 p-5">
                <span className="flex flex-wrap gap-1.5 text-xs font-bold">
                  <span className="rounded-full px-2.5 py-0.5" style={{ background: g.bg, color: g.color }}>
                    {g.who}
                  </span>
                  <span className="rounded-full bg-[#f2f7f9] px-2.5 py-0.5 text-muted">⏱ {g.minutes}분</span>
                </span>
                <b className="text-xl">{g.title}</b>
                <span className="text-sm text-muted">{g.text}</span>
                <span className="mt-1 w-fit rounded-full px-4 py-1.5 text-sm font-bold text-white" style={{ background: g.color }}>
                  놀이 시작 →
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <KidCard className="grid gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-bold">🧩 내가 모은 제주 미래 조각</h2>
          <p className="text-sm text-muted">
            <b className="text-ink">{n}</b> / {PIECES}
          </p>
        </div>
        <div className="grid grid-cols-6 gap-2 sm:grid-cols-12" aria-hidden="true">
          {Array.from({ length: PIECES }, (_, i) => (
            <span key={i} className={`flex aspect-square items-center justify-center rounded-2xl text-xl ${i < n ? "bg-[#ff8a3d] text-white shadow" : "border-2 border-dashed border-[#f1e6d8] text-[#e9d8c2]"}`}>
              {i < n ? "🧩" : "?"}
            </span>
          ))}
        </div>
        <p className="text-sm text-muted">교과서 한 장 · 미션 하나 · 놀이 하나를 해 볼 때마다 조각이 하나씩 채워져요. 기록은 이 기기에만 있어요.</p>
      </KidCard>
    </KidPage>
  );
}
