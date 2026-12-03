"use client";

// 바람귤 놀이터 — 바람귤이 오늘 데이터로 놀이 하나를 추천하고, 아래는 그림이 큰 놀이 카드(public/play/*.svg): 풍차 · 우주 집 · 탐구 노트 · 오늘의 도전 · 미래 연구소.
// "내가 모은 제주 미래 조각": 포인트 · 상점 없이, 교과서 · 미션 · 놀이를 하나 해 볼 때마다 조각 한 칸(이 기기에만 저장).
import { ChevronRight, Clock, Puzzle, Sparkles } from "lucide-react";
import Link from "next/link";
import Mascot from "@/components/Mascot";
import { KidCard, KidPage, PageHead, SectionTitle, Stamp } from "@/components/kid/KidUI";
import { useNow } from "@/hooks/useNow";
import { useProgress } from "@/hooks/useProgress";
import { num } from "@/lib/format";
import { pieces, PIECES } from "@/lib/progress";

const GAMES = [
  {
    id: "windmill",
    href: "/play/windmill",
    img: "/crew/sallang.png",
    title: "후~ 불어서 풍차 돌리기",
    who: "유치원 ~ 2학년",
    minutes: 5,
    text: "마이크에 입김을 불어 내 풍차를 돌리고, 오늘 제주 바람으로 도는 풍차와 비교해요.",
    bg: "#e3f4ea",
    color: "#2f9a57",
    stamp: true,
  },
  {
    id: "iss",
    href: "/play/iss",
    img: "/crew/banjjak.png",
    title: "우주 집 잡기",
    who: "유치원 ~ 5학년",
    minutes: 5,
    text: "사람이 사는 우주 집이 제주 하늘을 지나가는 시각을 알아보고, 하늘 지도에서 잡아요.",
    bg: "#e6e8fb",
    color: "#3b4bc8",
    stamp: true,
  },
  {
    id: "diary",
    href: "/diary",
    img: "/crew/gyul.png",
    title: "탐구 노트",
    who: "1 ~ 5학년",
    minutes: 5,
    text: "오늘 하늘과 바람을 적고, 내일 바람을 예측해요. 다음 날 맞았는지 확인해요.",
    bg: "#fff3e6",
    color: "#e8621a",
    stamp: false,
  },
  {
    id: "missions",
    href: "/missions",
    img: "/crew/gyul.png",
    title: "오늘의 도전",
    who: "유치원 ~ 5학년",
    minutes: 10,
    text: "먼저 예측하고, 오늘의 실제 제주 데이터로 확인하는 짧은 도전 20개.",
    bg: "#fde8e8",
    color: "#d64545",
    stamp: false,
  },
  {
    id: "labs",
    href: "/labs",
    img: "/crew/gyul.png",
    title: "미래 연구소",
    who: "3 ~ 5학년",
    minutes: 10,
    text: "에너지 · 우주 · 바다와 한라산 · 바이오 연구소에서 오늘 값으로 탐구해요.",
    bg: "#e2f3f7",
    color: "#1f8aa6",
    stamp: false,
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
      <PageHead icon={Sparkles} title="바람귤 놀이터" sub="오늘의 실제 제주 데이터로 하는 짧은 놀이예요. 선생님이 큰 화면에 띄우고 함께 해요." say="몸으로 해 보면 더 잘 기억나!" mood="wow" />

      {pick && (
        <Link href={pick.href} className="flex flex-wrap items-center gap-4 rounded-[28px] p-4 shadow-[0_8px_30px_rgba(28,35,39,0.08)] transition hover:-translate-y-0.5" style={{ background: pick.bg }}>
          <Mascot size={72} who={pick.id === "windmill" ? "sallang" : pick.id === "iss" ? "banjjak" : "gyul"} />
          <span className="grid min-w-0 flex-1 gap-0.5">
            <span className="text-xs font-bold" style={{ color: pick.color }}>
              {pick.id === "windmill" ? "살랑" : pick.id === "iss" ? "반짝" : "뀰"}의 오늘 추천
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

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {GAMES.map((g) => (
          <li key={g.id}>
            <Link href={g.href} className="grid h-full overflow-hidden rounded-[28px] bg-white shadow-[0_8px_30px_rgba(28,35,39,0.08)] transition hover:-translate-y-1">
              <span className="relative block" style={{ background: g.bg }}>
                <img src={g.img} alt="" width={320} height={200} className="aspect-[8/5] w-full object-contain bg-[#fdf3e4] p-2" />
                {g.stamp && (
                  <span className="absolute right-3 top-3">
                    <Stamp done={!!p.play[g.id]} />
                  </span>
                )}
              </span>
              <span className="grid gap-2 p-5">
                <span className="flex flex-wrap gap-1.5 text-xs font-bold">
                  <span className="rounded-full px-2.5 py-0.5" style={{ background: g.bg, color: g.color }}>
                    {g.who}
                  </span>
                  <span className="flex items-center gap-1 rounded-full bg-[#f2f7f9] px-2.5 py-0.5 text-muted">
                    <Clock size={12} aria-hidden="true" /> {g.minutes}분
                  </span>
                </span>
                <b className="text-xl">{g.title}</b>
                <span className="text-sm text-muted">{g.text}</span>
                <span className="mt-1 flex w-fit items-center gap-1 rounded-full px-4 py-1.5 text-sm font-bold text-white" style={{ background: g.color }}>
                  시작하기 <ChevronRight size={16} aria-hidden="true" />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <KidCard className="grid gap-3">
        <SectionTitle
          icon={Puzzle}
          title="내가 모은 제주 미래 조각"
          right={
            <p className="text-sm text-muted">
              <b className="text-ink">{n}</b> / {PIECES}
            </p>
          }
        />
        <div className="grid grid-cols-6 gap-2 sm:grid-cols-12" aria-hidden="true">
          {Array.from({ length: PIECES }, (_, i) => (
            <span key={i} className={`flex aspect-square items-center justify-center rounded-2xl text-xl ${i < n ? "bg-[#ff8a3d] text-white shadow" : "border-2 border-dashed border-[#f1e6d8] text-[#e9d8c2]"}`}>
              {i < n ? <Puzzle size={20} aria-hidden="true" /> : "?"}
            </span>
          ))}
        </div>
        <p className="text-sm text-muted">도감 한 장 · 도전 하나 · 놀이 하나를 해 볼 때마다 조각이 하나씩 채워져요. 기록은 이 기기에만 있어요.</p>
      </KidCard>
    </KidPage>
  );
}
