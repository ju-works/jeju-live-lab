"use client";

// 새 메인 화면 시안 v2 (2026-12-02). 어린이 학습 서비스처럼 "나"를 중심에 두고, 한 가지 주제색(감귤 피치)과 캐릭터(바람귤)로 묶었습니다.
//   위: 서비스 막대(로고 · 둥근 단추 · 알림)  왼쪽: 나의 자리(칭호 · 별명 · 날짜 · 모은 귤 · 이달 현황 · 보고서)
//   가운데 큰 판: 3D 제주(시그니처) + 주제 단추 + 지도 위 말풍선 / 오른쪽: 지금 제주 썸네일 카드
//   아래: 오늘의 탐구(어제 · 오늘 · 내일, 진행 막대) · 골라서 탐구(둥근 단추) · 이벤트 · 바람귤 말풍선
// 첫 화면(/)은 그대로 두고 이 주소에서만 봅니다.
import {
  Bell,
  BookOpen,
  ChevronRight,
  Cloud,
  Map as MapIcon,
  Menu,
  Moon,
  Mountain,
  NotebookPen,
  Orbit,
  Satellite,
  Sun,
  Target,
  Thermometer,
  Waves,
  Wind,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import JejuSceneView from "@/components/JejuSceneView";
import Mascot from "@/components/Mascot";
import { CREW, CREW_OF_CHAPTER, FACE_IMG, faceImg, loadMate, type CrewId } from "@/data/crew";
import { CHAPTERS } from "@/data/jeju";
import { useNow } from "@/hooks/useNow";
import { loadStudent, type StudentClass } from "@/lib/classroom";
import { checkPredictions, loadDiary, type DiaryEntry } from "@/lib/diary";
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
  orange: "#ff8a3d",
  orangeDeep: "#e8621a",
  peach: "#ffe2cc",
  cream: "#fff3e6",
  brown: "#5a2e14",
  ink: "#3b2b24",
  muted: "#9a7b6a",
};

// 은은한 바람 · 별 무늬 배경(직접 그린 SVG)
const PATTERN = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><g fill='none' stroke='#ece2d4' stroke-width='3' stroke-linecap='round'><path d='M14 30 q10 -10 20 0 t20 0'/><path d='M74 92 q8 -8 16 0 t16 0'/></g><g fill='#ece2d4'><path d='M92 22 l3 6 6 1 -4.5 4 1 6 -5.5 -3 -5.5 3 1 -6 -4.5 -4 6 -1z'/><circle cx='30' cy='86' r='3'/></g></svg>`,
)}")`;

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
      return { title: "지금 제주 바람", big: num(c?.wind, " m/s"), small: `${c?.wind_dir != null ? compassName(c.wind_dir) : "—"}쪽에서 불어와요`, say: (c?.wind ?? 0) >= 4 ? "풍력발전기가 힘차게 돌 바람이야!" : "살랑살랑, 풍차가 쉬엄쉬엄 돌아." };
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

/** 이 기기 기록으로 정하는 칭호(일기 일수). */
function titleOf(days: number): string {
  if (days >= 7) return "바람 연구원";
  if (days >= 3) return "꼬마 기상캐스터";
  return "새싹 탐구원";
}

function kstToday(at: Date) {
  const k = new Date(at.getTime() + 9 * 3600 * 1000);
  return `${k.getUTCMonth() + 1}월 ${k.getUTCDate()}일 ${"일월화수목금토"[k.getUTCDay()]}요일`;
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
    <section className={`rounded-[28px] p-5 shadow-[0_6px_0_rgba(232,98,26,0.08)] ${className}`} style={{ background: C.panel }}>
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
  const now = useNow();
  const data = now.status === "ready" ? now.data : null;
  const [topic, setTopic] = useState<TopicId>("wind");
  const t = TOPICS.find((x) => x.id === topic)!;
  const b = bubble(topic, data);
  const [student, setStudent] = useState<StudentClass | null>(null);
  const [mate, setMate] = useState<CrewId>("gyul");
  useEffect(() => {
    // 홈에서 고른 친구 얼굴을 프로필에(이 기기에만 기억)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMate(loadMate());
  }, []);
  const [diary, setDiary] = useState<DiaryEntry[]>([]);
  useEffect(() => {
    // 이 기기에 저장된 내 자리 · 일기(브라우저에만 있음)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStudent(loadStudent());
    setDiary(loadDiary());
  }, []);
  const onUnsupported = useCallback(() => {}, []);
  const checks = checkPredictions(diary);
  const hits = checks.filter((c) => c.hit).length;
  const oranges = diary.length * 10 + hits * 5; // 모은 귤: 일기 하루 10개 · 예측 맞히면 5개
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
    <div className="min-h-screen" style={{ background: C.bg, backgroundImage: PATTERN, color: C.ink }}>
      {/* ── 위: 서비스 막대 ── */}
      <header className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-3 px-4 pt-4">
        <Link href="/preview" className="flex items-center gap-1 rounded-full bg-white px-3 py-1.5 shadow-sm">
          <Mascot size={34} spin={false} />
          <span className="text-xl font-black tracking-tight" style={{ color: C.orange }}>
            제주 라이브랩
          </span>
        </Link>
        <nav className="flex gap-2">
          {[
            { href: "/diary", icon: NotebookPen, label: "탐구 노트" },
            { href: "/map", icon: MapIcon, label: "제주 지도" },
            { href: "/jeju", icon: BookOpen, label: "제주 자연 도감" },
          ].map((n) => (
            <Link key={n.label} href={n.href} className="flex items-center gap-1.5 rounded-full bg-white/80 px-3.5 py-2 text-sm font-bold shadow-sm hover:bg-white">
              <n.icon size={16} style={{ color: C.orange }} /> {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2" style={{ color: C.brown }}>
          <Link href="/teacher" className="hidden rounded-full px-3 py-2 text-sm font-bold sm:block" style={{ background: "#2f3a8f", color: "#fff" }}>
            선생님 자리
          </Link>
          <button type="button" aria-label="알림" className="grid h-10 w-10 place-items-center rounded-full bg-white/80">
            <Bell size={20} />
          </button>
          <button type="button" aria-label="메뉴" className="grid h-10 w-10 place-items-center rounded-full bg-white/80">
            <Menu size={20} />
          </button>
        </div>
      </header>

      {data?.demo && (
        <p className="mx-auto mt-3 max-w-[1240px] px-4 text-xs" style={{ color: C.muted }}>
          ※ 데모 화면: {data.demo.recorded} 에 실제로 받은 공공데이터를 다시 보여 주고 있어요.
        </p>
      )}

      <main className="mx-auto grid max-w-[1240px] gap-4 px-4 py-4 lg:grid-cols-[250px_minmax(0,1fr)]">
        {/* ── 왼쪽: 나의 자리 ── */}
        <aside className="grid content-start gap-4 rounded-[28px] p-4" style={{ background: "#fffdf9" }}>
          <div className="grid justify-items-center gap-1.5 text-center">
            <div className="h-28 w-28 rounded-full p-1" style={{ background: C.peach }}>
              <img src={faceImg(mate)} alt={CREW[mate].name} width={112} height={112} className={FACE_IMG} />
            </div>
            <span className="rounded-full border-2 px-2.5 py-0.5 text-xs font-bold" style={{ borderColor: C.orange, color: C.orangeDeep, background: "#fff" }}>
              칭호 · {titleOf(diary.length)}
            </span>
            <b className="text-lg">{student ? student.nickname : "바람귤 친구"}</b>
            <span className="text-sm" style={{ color: C.muted }}>
              오늘은 <b style={{ color: C.ink }}>{kstToday(at)}</b>
            </span>
          </div>
          <div className="grid justify-items-center gap-0.5 text-center">
            <span className="text-3xl" aria-hidden="true">
              🍊
            </span>
            <span className="text-xs" style={{ color: C.muted }}>
              내가 모은 귤
            </span>
            <b className="text-lg">{oranges.toLocaleString("ko-KR")}개</b>
          </div>
          <div>
            <h3 className="mb-2 text-sm font-extrabold">이달의 나의 현황</h3>
            <div className="grid gap-2 rounded-2xl p-3 text-sm font-bold text-white" style={{ background: `linear-gradient(135deg, ${C.orange}, #ff6f5b)` }}>
              <p className="flex justify-between">
                <span>탐구 노트</span>
                <span>{diary.length}일</span>
              </p>
              <p className="flex justify-between">
                <span>바람 예측</span>
                <span>
                  {hits}/{checks.length} 맞힘
                </span>
              </p>
            </div>
            <div className="mt-2 grid gap-1.5 px-1 text-sm">
              <p className="flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <BookOpen size={15} style={{ color: C.orange }} /> 읽은 도감
                </span>
                <b>{CHAPTERS.length}장 중</b>
              </p>
              <p className="flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Target size={15} style={{ color: C.orange }} /> 오늘의 도전
                </span>
                <b>20개</b>
              </p>
            </div>
          </div>
          <Link href="/diary" className="grid gap-1 rounded-2xl bg-white p-3">
            <span className="flex items-center justify-between text-sm font-extrabold">
              나의 탐구 보고서 <ChevronRight size={18} style={{ color: C.orange }} />
            </span>
            <span className="text-xs" style={{ color: C.muted }}>
              {student ? `${student.name} · 우리 반에 내기` : "학급 코드로 들어가면 선생님께 낼 수 있어요"}
            </span>
          </Link>
        </aside>

        <div className="grid min-w-0 content-start gap-4">
          {/* ── 가운데 큰 판: 3D 제주 + 지금 제주 ── */}
          <Panel>
            <SectionTitle
              title="지금, 제주"
              sub="오늘의 실제 데이터로 움직이는 3D 제주"
              right={
                <span className="rounded-full px-2.5 py-1 text-xs font-bold" style={{ background: C.cream, color: C.orangeDeep }}>
                  {data ? `${data.demo ? "데모" : "실제 관측"} · ${data.updated_at.slice(11, 16)}` : "불러오는 중…"}
                </span>
              }
            />
            <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_220px]">
              <div className="grid gap-3">
                <div className="relative h-[420px] overflow-hidden rounded-[20px] md:h-[500px]">
                  <JejuSceneView data={data} viewpoint={t.view} quality="high" layer={t.layer} onUnsupported={onUnsupported} className="h-full" />
                  {/* 주제 고르기: 지도 안쪽 위, 차분한 반투명 단추 묶음 */}
                  <div className="absolute left-1/2 top-3 flex -translate-x-1/2 gap-0.5 rounded-full bg-black/35 p-1 backdrop-blur-md" role="group" aria-label="무엇을 볼까요">
                    {TOPICS.map((x) => {
                      const on = topic === x.id;
                      return (
                        <button
                          key={x.id}
                          type="button"
                          aria-pressed={on}
                          onClick={() => setTopic(x.id)}
                          className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition sm:px-3 sm:text-[13px] ${on ? "bg-white text-[#3b2b24] shadow" : "text-white/85 hover:text-white"}`}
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
              <div className="grid content-start gap-2">
                <h3 className="text-sm font-extrabold">지금 제주는</h3>
                {nowCards.map((c) => (
                  <div key={c.label} className="flex items-center gap-3 rounded-2xl p-2.5" style={{ background: "#faf6f0" }}>
                    <IconDot icon={c.icon} color={c.color} />
                    <div className="grid">
                      <span className="text-xs" style={{ color: C.muted }}>
                        {c.label}
                      </span>
                      <b className="text-base">{c.value}</b>
                    </div>
                  </div>
                ))}
                <p className="text-[11px]" style={{ color: C.muted }}>
                  기상청 · 국립해양조사원 · 한국천문연구원
                </p>
              </div>
            </div>
          </Panel>

          {/* ── 오늘의 탐구 ── */}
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
                    <span className={`text-sm ${main ? "opacity-90" : ""}`} style={main ? undefined : { color: C.muted }}>
                      {ch.question}
                    </span>
                    <b className={main ? "text-2xl leading-snug" : "text-lg leading-snug"}>{ch.title}</b>
                    {main ? (
                      <>
                        <span className="mt-auto w-fit rounded-full px-5 py-2 text-sm font-extrabold" style={{ background: C.brown }}>
                          탐구하기
                        </span>
                        <span className="absolute -bottom-2 right-1">
                          <Mascot size={118} who={CREW_OF_CHAPTER[ch.id] ?? "gyul"} />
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

          {/* ── 아래 줄: 골라서 탐구 · 이벤트 · 말풍선 ── */}
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,0.9fr)]">
            <Panel>
              <SectionTitle title="골라서 탐구" sub="더 해 보고 싶다면!" />
              <div className="grid grid-cols-3 gap-2">
                {[
                  { href: "/diary", img: "/crew/gyul.png", label: "탐구 노트" },
                  { href: "/play/iss", img: "/crew/banjjak.png", label: "우주 집 잡기" },
                  { href: "/play/windmill", img: "/crew/sallang.png", label: "풍차 돌리기" },
                  { href: "/missions", img: "/crew/gyul.png", label: "오늘의 도전" },
                  { href: "/labs", img: "/crew/gyul.png", label: "미래 연구소" },
                  { href: "/jeju", img: `/crew/${CREW_OF_CHAPTER[today.id] ?? "gyul"}.png`, label: "자연 도감" },
                ].map((a) => (
                  <Link key={a.href} href={a.href} className="grid justify-items-center gap-1.5 rounded-[20px] p-1.5 pb-2.5 text-center text-sm font-extrabold hover:brightness-95" style={{ background: "#fff4d6" }}>
                    <img src={a.img} alt="" width={160} height={100} className="aspect-[8/5] w-full rounded-[14px] object-contain bg-[#fdf3e4] p-2" />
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
                <Mascot size={80} who="banjjak" />
              </span>
            </Link>
            <div className="relative grid content-start">
              <div className="relative rounded-[24px] border-2 bg-white px-4 py-3 text-center text-sm font-bold shadow-sm" style={{ borderColor: "#f0c9ad" }}>
                <span style={{ color: C.orangeDeep }}>내일 바람 예측</span>은
                <br />
                탐구 노트에서 할 수 있어!
                <Link href="/diary" className="ml-1 inline-grid h-6 w-6 place-items-center rounded-full align-middle text-white" style={{ background: C.orange }}>
                  <ChevronRight size={16} />
                </Link>
                <span className="absolute -bottom-2 right-10 h-4 w-4 rotate-45 border-b-2 border-r-2 bg-white" style={{ borderColor: "#f0c9ad" }} />
              </div>
              <span className="mt-1 justify-self-end">
                <Mascot size={130} mood="think" spin={false} />
              </span>
            </div>
          </div>
        </div>
      </main>

      <footer className="mt-2 border-t py-4" style={{ borderColor: "#e9e1d5", background: "#f1ebe2" }}>
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-4 gap-y-1 px-4 text-xs" style={{ color: C.muted }}>
          <b style={{ color: C.orange }}>JEJU LIVE LAB</b>
          <span>오늘의 제주가 오늘의 교과서가 된다</span>
          <span>데이터: 기상청 · 국립해양조사원 · 한국천문연구원(공공데이터포털) · Where the ISS at</span>
          <span>3D 땅 사진: Sentinel-2 cloudless 2024 (EOX, CC BY-NC-SA 4.0)</span>
        </div>
      </footer>
    </div>
  );
}
