"use client";

// 새 메인 화면 시안 v2 (2026-12-02). 어린이 학습 서비스처럼 "나"를 중심에 두고, 한 가지 주제색(감귤 피치)과 캐릭터(바람귤)로 묶었습니다.
//   위: 서비스 막대(로고 · 둥근 단추 · 알림)  왼쪽: 나의 자리(칭호 · 별명 · 날짜 · 모은 귤 · 이달 현황 · 보고서)
//   가운데 큰 판: 3D 제주(시그니처) + 주제 단추 + 지도 위 말풍선 / 오른쪽: 지금 제주 썸네일 카드
//   아래: 오늘의 탐구(어제 · 오늘 · 내일, 진행 막대) · 골라서 탐구(둥근 단추) · 이벤트 · 바람귤 말풍선
// 첫 화면(/)은 그대로 두고 이 주소에서만 봅니다.
import { KidPage, KidTabs, StateBox } from "@/components/kid/KidUI";
import DemoBanner from "@/components/DemoBanner";
import {
  ChevronRight,
  Cloud,
  Moon,
  Mountain,
  Orbit,
  Satellite,
  Sun,
  Thermometer,
  Waves,
  Wind,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";
import JejuSceneView from "@/components/JejuSceneView";
import CrewAvatar from "@/components/CrewAvatar";
import { useProfileMate } from "@/hooks/useMate";
import { CREW_OF_CHAPTER } from "@/data/crew";
import { artSrc } from "@/lib/art";
import { CHAPTERS } from "@/data/jeju";
import { useNow } from "@/hooks/useNow";
import { kmLabel, num, tideTrendLabel } from "@/lib/format";
import { chapterOfDay } from "@/lib/jeju";
import type { JejuNow } from "@/lib/now";
import { compassName, distanceKm, JEJU, type ViewpointId } from "@/lib/scene";
import { sunAltitudeAt } from "@/lib/sun";
import type { LayerId } from "@/lib/timeline";

// ── 색 (한 가지 주제색: 감귤 피치) ─────────────────────
const C = {
  bg: "#f7f2ea", // 아이보리~베이지 사이 연한 바탕
  panel: "#ffffff",
  orange: "#F6B47F",
  orangeDeep: "#e8621a",
  peach: "#ffe2cc",
  cream: "#fff3e6",
  brown: "#5a2e14",
  ink: "#3b2b24",
  muted: "#9a7b6a",
};


type TopicId = "wind" | "sun" | "sea" | "mountain" | "space";
const TOPICS: { id: TopicId; icon: LucideIcon; label: string; view: ViewpointId; layer: LayerId; color: string }[] = [
  { id: "wind", icon: Wind, label: "바람", view: "oreum", layer: "wind", color: "#2f9a57" },
  { id: "sun", icon: Sun, label: "햇빛", view: "oreum", layer: "base", color: "#f08a1c" },
  { id: "sea", icon: Waves, label: "바다", view: "sea", layer: "base", color: "#1f8aa6" },
  { id: "mountain", icon: Mountain, label: "한라산", view: "hallasan", layer: "temp", color: "#6b7a3a" },
  { id: "space", icon: Satellite, label: "우주", view: "space", layer: "base", color: "#3b4bc8" },
];

function bubble(topic: TopicId, d: JejuNow | null): { title: string; big: string; small: string; say: string } {
  const c = d?.layers.coast;
  const h = d?.layers.hallasan;
  const s = d?.layers.sea;
  const sky = d?.layers.sky;
  const iss = d?.layers.space?.iss;
  switch (topic) {
    case "wind":
      return { title: "지금 제주 바람", big: num(c?.wind, " m/s"), small: `${c?.wind_dir != null ? compassName(c.wind_dir) : "—"}쪽에서 불어와요`, say: c?.wind_dir != null ? `바람이 ${compassName(c.wind_dir)}쪽에서 불어와요.` : "바람 방향 자료를 기다리고 있어요." };
    case "sun": {
      const alt = d ? sunAltitudeAt(d.updated_at) : null;
      return { title: "오늘의 해", big: alt != null ? `${Math.round(alt)}°` : "—", small: `뜸 ${sky?.sunrise ?? "—"} · 짐 ${sky?.sunset ?? "—"}`, say: "해가 높을수록 햇빛 전기가 많이 생겨!" };
    }
    case "sea":
      return { title: "제주항 바다", big: num(s?.tide_cm, " cm", 0), small: tideTrendLabel(s?.tide_trend), say: "바다는 하루에 두 번 숨을 쉬듯 들어왔다 나가." };
    case "mountain":
      return { title: "한라산 꼭대기", big: num(h?.temp, "℃"), small: `제주시는 ${num(c?.temp, "℃")}`, say: "높이 올라갈수록 왜 추워질까? 땅을 눌러 봐!" };
    case "space":
      return { title: "우주 집(ISS)", big: iss ? `${Math.round(iss.altitude_km)} km` : "—", small: iss ? `제주에서 ${kmLabel(distanceKm(JEJU, { lat: iss.lat, lng: iss.lon }))}` : "—", say: "사람이 사는 우주 집이 지금도 지구를 돌고 있어!" };
  }
}

function IconDot({ icon: Icon, color, size = 40 }: { icon: LucideIcon; color: string; size?: number }) {
  return (
    <span className="grid shrink-0 place-items-center rounded-full" style={{ width: size, height: size, background: `${color}1f`, color }}>
      <Icon size={size * 0.5} strokeWidth={2.4} />
    </span>
  );
}

function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-[28px] border border-[#f3e4cf]/60 bg-white/95 p-4 shadow-[0_8px_30px_rgba(28,35,39,0.08)] sm:p-5 ${className}`} >
      {children}
    </section>
  );
}

function SectionTitle({ title, sub, right }: { title: string; sub?: string; right?: React.ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
      <h2 className="text-lg font-extrabold" style={{ color: C.ink }}>
        {title}
      </h2>
      {sub && (
        <span className="border-l pl-3 text-sm" style={{ color: C.muted, borderColor: "#f0d9c8" }}>
          {sub}
        </span>
      )}
      <span className="ml-auto">{right}</span>
    </div>
  );
}

export default function PreviewHome() {
  const mate = useProfileMate();
  const now = useNow();
  const data = now.status === "ready" ? now.data : null;
  const [topic, setTopic] = useState<TopicId>("wind");
  const t = TOPICS.find((x) => x.id === topic)!;
  const b = bubble(topic, data);
  const onUnsupported = useCallback(() => {}, []);
  const at = data ? new Date(data.updated_at) : new Date();
  const day = (n: number) => chapterOfDay(new Date(at.getTime() + n * 86400000));
  const today = day(0);
  const lessons = [
    { tag: "지난 탐구", ch: day(-1) },
    { tag: "오늘 탐구", ch: today },
    { tag: "다음 탐구", ch: day(1) },
  ];
  const coast = data?.layers.coast;
  const nowCards: { icon: LucideIcon; label: string; value: string; color: string }[] = [
    { icon: Wind, label: "바람", value: num(coast?.wind, " m/s"), color: "#2f9a57" },
    { icon: Thermometer, label: "기온", value: num(coast?.temp, "℃"), color: "#e8621a" },
    { icon: Cloud, label: "하늘", value: coast?.sky_label ?? "—", color: "#5b8fb0" },
    { icon: Waves, label: "물 높이", value: num(data?.layers.sea?.tide_cm, " cm", 0), color: "#1f8aa6" },
    { icon: Moon, label: "달 나이", value: num(data?.layers.sky?.moon_age, "일"), color: "#3b4bc8" },
  ];

  return (
    <KidPage wide>
      <DemoBanner data={data} />
      {now.status === "error" && (
        <StateBox kind="error" title="오늘 제주 값을 불러오지 못했어요" detail="잠시 뒤에 다시 열어 주시거나 아래 3D 제주에서 다른 메뉴로 이동해 보세요." />
      )}
      {/* 세로로 길게 내리지 않게: 큰 칸 3개를 탭으로(3D 는 첫 탭) */}
      <KidTabs
        label="오늘 화면 고르기"
        tabs={[
          {
            id: "now",
            emoji: "🏝️",
            label: "지금 제주",
            panel: (
          <Panel>
            <SectionTitle
              title="지금, 제주"
              sub="오늘의 실제 데이터로 움직이는 3D 제주"
              right={
                <span className="rounded-full px-2.5 py-1 text-xs font-bold" style={{ background: C.cream, color: C.orangeDeep }}>
                  {data ? `${data.demo ? "데모" : "실제 관측"} · ${data.updated_at.slice(11, 16)}` : now.status === "error" ? "연결 확인 필요" : "불러오는 중…"}
                </span>
              }
            />
            <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_220px]">
              <div className="grid gap-3">
                <div className="relative h-[340px] overflow-hidden rounded-[22px] md:h-[500px]">
                  <JejuSceneView data={data} viewpoint={t.view} quality="high" layer={t.layer} onUnsupported={onUnsupported} className="h-full" />
                  {/* 주제 고르기: 지도 안쪽 위, 차분한 반투명 단추 묶음 */}
                  <div className="no-scrollbar absolute left-1/2 top-3 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 gap-0.5 overflow-x-auto rounded-full bg-black/35 p-1 backdrop-blur-md" role="group" aria-label="무엇을 볼까요">
                    {TOPICS.map((x) => {
                      const on = topic === x.id;
                      return (
                        <button
                          key={x.id}
                          type="button"
                          aria-pressed={on}
                          onClick={() => setTopic(x.id)}
                          className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold transition sm:px-3 sm:text-[13px] ${on ? "bg-white text-[#3b2b24] shadow" : "text-white/85 hover:text-white"}`}
                        >
                          <x.icon size={14} strokeWidth={2.2} /> {x.label}
                        </button>
                      );
                    })}
                  </div>
                  {/* 지금 값: 작은 반투명 칩 */}
                  <div className="pointer-events-none absolute left-3 top-14 flex items-center gap-2 rounded-xl bg-black/40 px-3 py-1.5 text-white backdrop-blur-md">
                    <span className="h-2 w-2 rounded-full" style={{ background: t.color, boxShadow: `0 0 0 3px ${t.color}55` }} />
                    <span className="text-[11px] text-white/75">{b.title}</span>
                    <b className="text-sm">{b.big}</b>
                    <span className="hidden text-[11px] text-white/75 sm:inline">· {b.small}</span>
                  </div>
                  <p className="pointer-events-none absolute bottom-3 right-3 max-w-[60%] rounded-xl bg-black/40 px-3 py-1.5 text-xs text-white backdrop-blur-md">🍊 {b.say}</p>
                  <Link href="/map" className="absolute bottom-3 left-3 rounded-full bg-black/40 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md hover:bg-black/55">
                    데이터 겹 · 시간 이동 →
                  </Link>
                </div>
              </div>
              <div className="grid grid-cols-2 content-start gap-2 sm:grid-cols-3 xl:flex xl:h-[500px] xl:flex-col xl:gap-2">
                <h3 className="col-span-2 text-sm font-extrabold sm:col-span-3 xl:col-span-1">지금 제주는</h3>
                {nowCards.map((c) => (
                  <div key={c.label} className="flex items-center gap-2 rounded-2xl px-2.5 py-2 xl:gap-3 xl:p-2.5" style={{ background: "#faf6f0" }}>
                    <span className="hidden sm:block"><IconDot icon={c.icon} color={c.color} size={34} /></span>
                    <div className="grid min-w-0">
                      <span className="text-xs" style={{ color: C.muted }}>
                        {c.label}
                      </span>
                      <b className="truncate text-sm leading-tight sm:text-base">{c.value}</b>
                    </div>
                  </div>
                ))}
                <p className="col-span-2 text-[11px] sm:col-span-3 xl:col-span-1" style={{ color: C.muted }}>
                  기상청 · 국립해양조사원 · 한국천문연구원
                </p>
                <Link href="/map" className="col-span-2 mt-1 flex min-h-11 items-center justify-between rounded-2xl bg-[#fff0df] px-3.5 py-2.5 text-sm font-extrabold text-[#a94e16] transition hover:-translate-y-0.5 hover:bg-[#ffe4c7] sm:col-span-3 xl:col-span-1 xl:mt-auto">
                  <span>3D 탐험 · 제주 펼치기</span><span aria-hidden="true">→</span>
                </Link>
              </div>
            </div>
          </Panel>
            ),
          },
          {
            id: "lesson",
            emoji: "📖",
            label: "오늘 탐구",
            panel: (
          <Panel>
            <SectionTitle
              title="오늘의 탐구"
              sub="탐구한 장도 언제든 다시 볼 수 있어요!"
              right={
                <span className="flex items-center gap-2 text-sm font-bold">
                  제주 자연 도감
                  <span className="h-2.5 w-28 overflow-hidden rounded-full" style={{ background: C.peach }}>
                    <span className="block h-full rounded-full" style={{ width: `${(today.no / CHAPTERS.length) * 100}%`, background: C.orange }} />
                  </span>
                  <span style={{ color: C.orangeDeep }}>{Math.round((today.no / CHAPTERS.length) * 100)}%</span>
                </span>
              }
            />
            <div className="grid gap-3 md:grid-cols-[1fr_1.5fr_1fr]">
              {lessons.map(({ tag, ch }, i) => {
                const main = i === 1;
                return (
                  <Link
                    key={tag}
                    href={`/jeju/${ch.id}`}
                    className="relative grid min-h-[200px] content-start gap-2 overflow-hidden rounded-[22px] p-4 transition hover:-translate-y-0.5"
                    style={{ background: main ? `linear-gradient(160deg, ${C.orange}, #ff6f5b)` : C.cream, color: main ? "#fff" : C.ink }}
                  >
                    <span className="flex items-center gap-2">
                      <span className="rounded-full px-2.5 py-0.5 text-xs font-extrabold" style={{ background: main ? "rgba(255,255,255,0.25)" : C.peach, color: main ? "#fff" : C.orangeDeep }}>
                        {tag}
                      </span>
                      <span className="rounded-full border px-2 py-0.5 text-xs" style={{ borderColor: main ? "rgba(255,255,255,0.6)" : "#f0c9ad" }}>
                        제{ch.no}장
                      </span>
                    </span>
                    <span className={main ? "pr-20 text-sm opacity-90" : "text-sm"} style={main ? undefined : { color: C.muted }}>
                      {ch.question}
                    </span>
                    <b className={main ? "pr-20 text-2xl leading-snug" : "text-lg leading-snug"}>{ch.title}</b>
                    {main ? (
                      <>
                        <span className="mt-auto inline-flex min-h-10 w-fit items-center rounded-full px-5 py-2 text-sm font-extrabold shadow-sm" style={{ background: C.brown }}>
                          탐구하기
                        </span>
                        <span className="absolute bottom-2 right-2">
                          <CrewAvatar id={CREW_OF_CHAPTER[ch.id] ?? "sprout"} size={80} fullBody />
                        </span>
                      </>
                    ) : (
                      <span className="mt-auto grid h-10 w-10 place-items-center rounded-full bg-white" style={{ color: C.orange }}>
                        <ChevronRight size={22} />
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </Panel>
            ),
          },
          {
            id: "more",
            emoji: "✨",
            label: "더 해 보기",
            panel: (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,0.9fr)]">
            <Panel>
              <SectionTitle title="골라서 탐구" sub="더 해 보고 싶다면!" />
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {[
                  { href: "/diary", img: artSrc("diary-write") ?? "/play/diary.svg", label: "탐구 노트" },
                  { href: "/play/iss", img: artSrc("catalog-play-iss") ?? "/play/iss.svg", label: "우주 집 잡기" },
                  { href: "/play/windmill", img: artSrc("catalog-play-windmill") ?? "/play/windmill.svg", label: "풍차 돌리기" },
                  { href: "/missions", img: artSrc("challenge-start") ?? "/play/missions.svg", label: "오늘의 도전" },
                  { href: "/labs", img: artSrc("banner-energy") ?? "/play/labs.svg", label: "미래 연구소" },
                  { href: "/jeju", img: artSrc(`chapter-${today.id}`) ?? `/jeju/${today.id}.svg`, label: "자연 도감" },
                ].map((a) => (
                  <Link key={a.href} href={a.href} className="art-card grid justify-items-center gap-1.5 rounded-[20px] p-2 pb-2.5 text-center text-sm font-extrabold hover:brightness-95" style={{ background: "#fff4d6" }}>
                    <img src={a.img} alt="" width={160} height={100} className="aspect-[8/5] w-full rounded-[14px] object-contain" />
                    {a.label}
                  </Link>
                ))}
              </div>
            </Panel>
            <Link
              href="/play/iss"
              className="relative grid content-start gap-1 overflow-hidden rounded-[28px] p-5 text-center"
              style={{ background: "linear-gradient(180deg, #cfe3ff, #e9f1ff)" }}
            >
              <span className="mx-auto"><IconDot icon={Orbit} color="#3b4bc8" size={44} /></span>
              <b className="text-lg" style={{ color: "#2b3a8f" }}>
                오늘 밤 우주 집 찾기
              </b>
              <span className="text-sm" style={{ color: "#4b5b8f" }}>
                제주 하늘을 지나가는 시각을 알아보고
                <br />
                하늘 지도에서 잡아 봐요!
              </span>
              <span className="mx-auto mt-2">
                <CrewAvatar id="banjjak" size={80} fullBody />
              </span>
            </Link>
            <div className="relative grid content-start">
              <div className="relative rounded-[24px] border-2 bg-white px-4 py-3 text-center text-sm font-bold shadow-sm" style={{ borderColor: "#f0c9ad" }}>
                <span style={{ color: C.orangeDeep }}>내일 바람 예측</span>은
                <br />
                탐구 노트에서 할 수 있어!
                <Link href="/diary" aria-label="탐구 노트로 가기" className="ml-1 inline-grid h-8 w-8 place-items-center rounded-full align-middle text-white transition hover:scale-105" style={{ background: C.orange }}>
                  <ChevronRight size={18} />
                </Link>
                <span className="absolute -bottom-2 right-10 h-4 w-4 rotate-45 border-b-2 border-r-2 bg-white" style={{ borderColor: "#f0c9ad" }} />
              </div>
              <span className="mt-1 justify-self-end">
                {mate ? <CrewAvatar id={mate} size={110} fullBody /> : <span aria-hidden="true" className="mt-1 h-[110px] w-[110px]" />}
              </span>
            </div>
          </div>
            ),
          },
        ]}
      />
      <footer className="mt-2 rounded-[24px] border px-4 py-4" style={{ borderColor: "#e9e1d5", background: "#f1ebe2" }}>
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-1 text-xs" style={{ color: C.muted }}>
          <b style={{ color: C.orange }}>JEJU LIVE LAB</b>
          <span>오늘의 제주가 오늘의 교과서가 된다</span>
          <span>데이터: 기상청 · 국립해양조사원 · 한국천문연구원(공공데이터포털) · Where the ISS at</span>
          <span>3D 땅 사진: Sentinel-2 cloudless 2024 (EOX, CC BY-NC-SA 4.0)</span>
        </div>
      </footer>
    </KidPage>
  );
}
