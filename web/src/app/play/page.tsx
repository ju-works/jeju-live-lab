"use client";

// 바람귤 놀이터 — 바람귤이 오늘 데이터로 놀이 하나를 추천하고, 아래는 그림이 큰 놀이 카드(public/play/*.svg): 풍차 · 우주 집 · 탐구 노트 · 오늘의 도전 · 미래 연구소.
// "내가 모은 제주 미래 조각": 포인트 · 상점 없이, 교과서 · 미션 · 놀이를 하나 해 볼 때마다 조각 한 칸(이 기기에만 저장).
import { ChevronRight, Clock, Eye, Lightbulb, PartyPopper, Puzzle, Sparkles } from "lucide-react";
import Link from "next/link";
import CrewAvatar from "@/components/CrewAvatar";
import ArtCard from "@/components/ArtCard";
import TopicCardCatalog from "@/components/TopicCardCatalog";
import { artSrc } from "@/lib/art";
import { CREW, type CrewId } from "@/data/crew";
import { AgeSwitch, FlowSteps, KidCard, KidPage, KidTabs, PageHead, SectionTitle, Stamp, type AgeBand, useAgeBand, WhereBar } from "@/components/kid/KidUI";
import { useNow } from "@/hooks/useNow";
import { useProgress } from "@/hooks/useProgress";
import { num } from "@/lib/format";
import { pieces, PIECES } from "@/lib/progress";

const GAMES = [
  {
    id: "windmill",
    tab: "wind",
    say: "후~ 불면 풍차가 빙글빙글!",
    low: true,
    href: "/play/windmill",
    img: artSrc("catalog-play-windmill") ?? "/play/windmill.svg",
    title: "후~ 불어서 풍차 돌리기",
    who: "유아 · 저학년",
    minutes: 5,
    text: "마이크에 입김을 불어 내 풍차를 돌리고, 오늘 제주 바람으로 도는 풍차와 비교해요.",
    bg: "#e3f4ea",
    color: "#2f9a57",
    stamp: true,
  },
  {
    id: "iss",
    tab: "space",
    say: "우주 집을 잡아 보자!",
    low: true,
    href: "/play/iss",
    img: artSrc("catalog-play-iss") ?? "/play/iss.svg",
    title: "우주 집 잡기",
    who: "유아 ~ 고학년",
    minutes: 5,
    text: "사람이 사는 우주 집이 제주 하늘을 지나가는 시각을 알아보고, 하늘 지도에서 잡아요.",
    bg: "#e6e8fb",
    color: "#3b4bc8",
    stamp: true,
  },
  {
    id: "tide",
    tab: "wind",
    say: "바닷물이 가장 낮은 때는 언제일까?",
    low: true,
    href: "/play/tide",
    img: artSrc("catalog-play-tide") ?? "/missions/l02-tide-in-out.svg",
    title: "밀물·썰물 하루 그래프",
    who: "저학년 · 고학년",
    minutes: 5,
    text: "바람귤을 끌어 바닷물이 가장 낮을 때를 예측하고, 오늘 물 높이 그래프로 확인해요.",
    bg: "#e2f1fa",
    color: "#2b7bb9",
    stamp: false,
  },
  {
    id: "sat",
    tab: "space",
    say: "우주에서 제주를 내려다보자!",
    low: true,
    href: "/play/sat",
    img: artSrc("catalog-space-iss") ?? "/cards/diary-sky.svg",
    title: "우주에서 본 오늘의 제주",
    who: "저학년 · 고학년",
    minutes: 5,
    text: "창밖 하늘을 관측하고, 천리안 위성 사진 · 기상청 하늘 상태와 나란히 비교해요.",
    bg: "#e6e8fb",
    color: "#3b4bc8",
    stamp: false,
  },
  {
    id: "bio",
    tab: "lab",
    say: "오늘 날씨로 실험해 볼까?",
    low: true,
    href: "/play/bio",
    img: artSrc("catalog-play-bio") ?? "/cards/diary-sky.svg",
    title: "자연 건강 실험실",
    who: "저학년 · 고학년",
    minutes: 5,
    text: "오늘 습도로 귤 껍질 말리기, 지금 해 높이로 그림자 탐정. 준비물 없이 화면에서.",
    bg: "#fff4e2",
    color: "#e0661a",
    stamp: false,
  },
  {
    id: "water",
    tab: "wind",
    say: "나랑 같이 땅속으로 가 볼래?",
    low: true,
    href: "/play/water",
    img: artSrc("chapter-spring-water") ?? "/cards/diary-sky.svg",
    title: "물방울 여행",
    who: "저학년 · 고학년",
    minutes: 5,
    text: "한라산 비가 땅속으로 스며들어 바닷가에서 솟기까지. 지금 비 · 습도 값과 함께.",
    bg: "#e6f5fa",
    color: "#1f8aa6",
    stamp: false,
  },
  {
    id: "pair",
    tab: "lab",
    say: "짝에게 오늘 제주 문제를 내 보자!",
    low: true,
    href: "/play/pair",
    img: artSrc("catalog-play-pair") ?? "/cards/diary-sky.svg",
    title: "짝 퀴즈",
    who: "저학년 · 고학년",
    minutes: 5,
    text: "오늘 바람 · 기온 · 바다 값으로 짝에게 문제를 내고, 실제 값으로 확인해요.",
    bg: "#fff4e2",
    color: "#e0661a",
    stamp: false,
  },
  {
    id: "move",
    tab: "lab",
    say: "다 같이 일어나 볼까?",
    low: true,
    href: "/play/move",
    img: "/art/catalog-play-move.webp",
    title: "몸 놀이 큰 화면",
    who: "4~6세 · 저학년",
    minutes: 5,
    text: "지금 바람 세기로 나무 흉내, 밀물 · 썰물로 앞뒤 걷기, 우주 집에 손 흔들기.",
    bg: "#e8f7ee",
    color: "#2f9a57",
    stamp: false,
  },
  {
    id: "sky",
    tab: "space",
    say: "오늘 밤 어떤 별자리가 떠 있을까?",
    low: true,
    href: "/play/sky",
    img: artSrc("catalog-play-sky") ?? "/play/iss.svg",
    title: "오늘 밤 제주 하늘",
    who: "저학년 · 고학년",
    minutes: 5,
    text: "지금 시각으로 계산한 별자리 지도. 어느 쪽 하늘에 뜰지 생각하고 확인해요.",
    bg: "#e6e8fb",
    color: "#3b4bc8",
    stamp: false,
  },
  {
    id: "diary",
    tab: "record",
    say: "오늘 하늘을 그려 볼까?",
    low: true,
    href: "/diary",
    img: artSrc("diary-write") ?? "/play/diary.svg",
    title: "탐구 노트",
    who: "저학년 · 고학년",
    minutes: 5,
    text: "오늘 하늘과 바람을 적고, 내일 바람을 예측해요. 다음 날 맞았는지 확인해요.",
    bg: "#fff3e6",
    color: "#e8621a",
    stamp: false,
  },
  {
    id: "missions",
    tab: "record",
    say: "맞힐까? 먼저 골라 봐!",
    low: true,
    href: "/missions",
    img: artSrc("challenge-start") ?? "/play/missions.svg",
    title: "오늘의 도전",
    who: "유아 ~ 고학년",
    minutes: 10,
    text: "먼저 예측하고, 오늘의 실제 제주 데이터로 확인하는 짧은 도전 20개.",
    bg: "#fde8e8",
    color: "#d64545",
    stamp: false,
  },
  {
    id: "labs",
    tab: "record",
    say: "연구원이 되어 볼까?",
    low: false,
    href: "/labs",
    img: artSrc("banner-energy") ?? "/play/labs.svg",
    title: "미래 연구소",
    who: "고학년",
    minutes: 10,
    text: "에너지 · 우주 · 바다와 한라산 · 바이오 연구소에서 오늘 값으로 탐구해요.",
    bg: "#e2f3f7",
    color: "#1f8aa6",
    stamp: false,
  },
] as const;

// 고학년 보기의 놀이 흐름(학습 원칙: 예측 → 관찰 → 놀람 → 이름 붙이기)
const PLAY_FLOW = [
  { label: "먼저 예측", icon: Lightbulb },
  { label: "놀이로 관찰", icon: Eye },
  { label: "오늘 값과 비교", icon: PartyPopper },
  { label: "조각 모으기", icon: Puzzle },
];

const PLAY_CATALOG = [
  { slot: "catalog-play-windmill", title: "풍차와 바람", description: "오늘 바람과 풍력 발전을 몸으로 느껴봐요.", ratio: "card" },
  { slot: "catalog-play-iss", title: "우주 집 ISS", description: "실시간 통과 시각과 방향을 살펴봐요.", ratio: "card" },
  { slot: "catalog-play-sky", title: "오늘 밤 제주 하늘", description: "구름과 달, 별을 관찰해요.", ratio: "card" },
  { slot: "chapter-spring-water", title: "물방울 여행", description: "한라산에서 바다까지 물의 길을 따라가요.", ratio: "card" },
  { slot: "catalog-play-bio", title: "자연 건강 실험실", description: "준비물 없이 식물과 자외선을 가볍게 살펴봐요.", ratio: "card" },
  { slot: "catalog-play-pair", title: "짝 퀴즈", description: "오늘의 실시간 값으로 친구와 예측해요.", ratio: "card" },
] as const;

export default function PlayPage() {
  const now = useNow();
  const data = now.status === "ready" ? now.data : null;
  const p = useProgress();
  const wind = data?.layers.coast?.wind ?? null;
  // 바람이 3 m/s 넘으면 풍차, 아니면 우주 집(바람 값이 없으면 추천하지 않음)
  const pick = wind == null ? null : wind >= 3 ? GAMES[0] : GAMES[1];
  const n = pieces(p);
  const [band] = useAgeBand();

  return (
    <KidPage>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <WhereBar trail={[{ label: "제주 놀이터", icon: Sparkles }]} back="/" big={band === "low"} />
        <AgeSwitch />
      </div>
      {band === "low" ? (
        null /* 저학년: 제목은 위 "지금 여기" 띠에 있고, 바람귤은 추천 칸에 있어서 한 화면에 들어가게 뺐어요 */
      ) : (
        <PageHead icon={Sparkles} crew="gyul" theme="play" title="제주 놀이터" sub="오늘의 실제 제주 데이터로 하는 짧은 놀이예요. 선생님이 큰 화면에 띄우고 함께 해요." say="예측하고, 놀고, 오늘 값과 비교해 보자!" mood="think" />
      )}

      {pick && (
        <Link href={pick.href} className="flex items-center gap-3 rounded-[24px] px-3 py-2 shadow-[0_8px_30px_rgba(28,35,39,0.08)] transition hover:-translate-y-0.5" style={{ background: pick.bg }}>
          <CrewAvatar id={PLAY_CREW[pick.id]} size={44} />
          <span className="grid min-w-0 flex-1 gap-0.5">
            <span className="text-xs font-bold" style={{ color: pick.color }}>
              {CREW[PLAY_CREW[pick.id]].name}의 오늘 추천 · {pick.title}
            </span>
            <b className="text-sm leading-snug">
              {pick.id === "windmill" ? `지금 제주 바람 ${num(wind, " m/s")}! 풍차 놀이 딱 좋은 날이야.` : `지금 바람은 ${num(wind, " m/s")}로 잔잔해. 오늘은 우주 집을 잡아 볼까?`}
            </b>
          </span>
          <span className="shrink-0 rounded-full px-3 py-1.5 text-sm font-bold text-white" style={{ background: pick.color }}>
            가기 →
          </span>
        </Link>
      )}

      <ArtCard slot="banner-playground" fit="cover" className="order-last h-[clamp(90px,17dvh,150px)] w-full rounded-2xl sm:order-none" />
      <KidTabs
        label="놀이 고르기"
        tabs={[
          ...PLAY_TABS.map((t) => ({ id: t.id, emoji: t.emoji, label: t.label, panel: <GameList band={band} games={GAMES.filter((g) => g.tab === t.id)} done={p.play} /> })),
          { id: "pieces", emoji: "🧩", label: "조각", panel: <Pieces n={n} /> },
        ]}
      />
      <TopicCardCatalog title="놀이터 그림카드" items={PLAY_CATALOG} />
    </KidPage>
  );
}

// 놀이 묶음 탭(한 탭에 3개씩 — 스크롤 없이 한눈에)
const PLAY_TABS = [
  { id: "wind", emoji: "🌊", label: "바람·물" },
  { id: "space", emoji: "🚀", label: "우주" },
  { id: "lab", emoji: "🧪", label: "실험" },
  { id: "record", emoji: "📒", label: "기록" },
] as const;

type Game = (typeof GAMES)[number];

const PLAY_CREW: Record<Game["id"], CrewId> = {
  windmill: "sallang", iss: "banjjak", tide: "sumbi", sat: "cosmos",
  bio: "droplet", water: "lighthouse", pair: "doldol", move: "gyul",
  sky: "banjjak", diary: "camellia", missions: "cosmos", labs: "sprout",
};

function GameList({ band, games, done }: { band: AgeBand; games: readonly Game[]; done: Record<string, unknown> }) {
  return band !== "high" ? (
        /* 유아·저학년: 그림 카드 · 말 한 줄 · 시작 단추(2~3열, 한 화면에) */
        <div className="grid gap-3">
          <p className="text-xs font-bold text-muted">활동 방법: 카드를 골라 직접 해 본 뒤, 오늘의 실제 제주 값과 비교해 봐요.</p>
          <ul className="grid gap-3 sm:grid-cols-3">
          {games.filter((g) => g.low).map((g) => (
            <li key={g.id}>
              <Link href={g.href} className="flex h-full overflow-hidden rounded-[28px] bg-white sm:grid shadow-[0_8px_30px_rgba(28,35,39,0.08)] transition hover:-translate-y-1">
                <span className="relative block w-24 shrink-0 sm:w-auto" style={{ background: g.bg }}>
                  <img src={g.img} alt="" width={480} height={300} className="h-full w-full object-cover sm:aspect-[8/5] sm:h-auto" />
                  {g.stamp && (
                    <span className="absolute right-2 top-2">
                      <Stamp done={!!done[g.id]} small />
                    </span>
                  )}
                </span>
                <span className="grid content-start gap-1 p-2.5">
                  <b className="text-base leading-tight">{g.title}</b>
                  <span className="flex items-center gap-1.5 text-sm leading-snug"><CrewAvatar id={PLAY_CREW[g.id]} size={28} alt="" />{g.say}</span>
                  <span className="flex min-h-10 w-fit items-center gap-1 rounded-full px-4 text-base font-extrabold text-white" style={{ background: g.color }}>
                    시작! <ChevronRight size={22} aria-hidden="true" />
                  </span>
                </span>
              </Link>
            </li>
          ))}
          </ul>
        </div>
      ) : (
        /* 고학년: 놀이 흐름 띠 + 한 줄 목록(대상 · 시간 · 하는 일) */
        <KidCard className="grid gap-4">
          <FlowSteps title="놀이 흐름" steps={PLAY_FLOW} />
          <ul className="grid gap-2">
            {games.map((g) => (
              <li key={g.id}>
                <Link href={g.href} className="group flex items-center gap-3 rounded-[18px] bg-[#fffaf3] p-2 pr-3 transition hover:bg-[#fff3e6]">
                  <img src={g.img} alt="" width={128} height={80} className="aspect-[8/5] w-20 shrink-0 rounded-xl object-cover sm:w-32" style={{ background: g.bg }} />
                  <span className="grid min-w-0 flex-1 gap-1">
                    <span className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
                      <CrewAvatar id={PLAY_CREW[g.id]} size={28} alt="" />
                      <b className="mr-1 text-base text-ink">{g.title}</b>
                      <span className="rounded-full px-2 py-0.5" style={{ background: g.bg, color: g.color }}>
                        {g.who}
                      </span>
                      <span className="flex items-center gap-1 rounded-full bg-[#f2f7f9] px-2 py-0.5 text-muted">
                        <Clock size={12} aria-hidden="true" /> {g.minutes}분
                      </span>
                    </span>
                    <span className="line-clamp-2 text-sm text-muted">{g.text}</span>
                  </span>
                  {g.stamp && <Stamp done={!!done[g.id]} small />}
                  <ChevronRight size={18} className="shrink-0 text-[#ff8a3d] transition group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </KidCard>
      );
}

function Pieces({ n }: { n: number }) {
  return (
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
  );
}
