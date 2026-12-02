"use client";

// 새 메인 화면 시안 (2026-12-02). 3D 제주가 시그니처: 주제 단추를 누르면 시점 · 데이터 겹이 바뀌고 지도 위에 말풍선 카드가 떠요.
// 왼쪽: 바람귤 + 내 자리 / 오른쪽: 오늘 제주 값 / 아래: 오늘의 탐구(어제 · 오늘 · 내일) + 골라 하는 활동.
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import DemoBanner from "@/components/DemoBanner";
import JejuSceneView from "@/components/JejuSceneView";
import Mascot from "@/components/Mascot";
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

type TopicId = "wind" | "sun" | "sea" | "mountain" | "space";

const TOPICS: { id: TopicId; emoji: string; label: string; view: ViewpointId; layer: LayerId; color: string }[] = [
  { id: "wind", emoji: "🌬️", label: "바람", view: "oreum", layer: "wind", color: "#2f9a57" },
  { id: "sun", emoji: "☀️", label: "햇빛", view: "oreum", layer: "base", color: "#f08a1c" },
  { id: "sea", emoji: "🌊", label: "바다", view: "sea", layer: "base", color: "#1f8aa6" },
  { id: "mountain", emoji: "🏔️", label: "한라산", view: "hallasan", layer: "temp", color: "#5b6b3a" },
  { id: "space", emoji: "🛰️", label: "우주", view: "space", layer: "base", color: "#3b4bc8" },
];

/** 주제마다 지도 위 말풍선: 실제 값 두세 개 + 바람귤 한마디. 값이 없으면 "—". */
function bubble(topic: TopicId, d: JejuNow | null): { title: string; lines: string[]; say: string } {
  const c = d?.layers.coast;
  const h = d?.layers.hallasan;
  const s = d?.layers.sea;
  const sky = d?.layers.sky;
  const iss = d?.layers.space?.iss;
  switch (topic) {
    case "wind":
      return {
        title: "지금 제주 바람",
        lines: [`세기 ${num(c?.wind, " m/s")}`, `불어오는 쪽 ${c?.wind_dir != null ? compassName(c.wind_dir) : "—"}`],
        say: (c?.wind ?? 0) >= 4 ? "풍력발전기가 힘차게 돌 바람이야!" : "살랑살랑, 풍차가 쉬엄쉬엄 돌아.",
      };
    case "sun": {
      const alt = d ? sunAltitudeAt(d.updated_at) : null;
      return {
        title: "오늘의 해",
        lines: [`해 뜸 ${sky?.sunrise ?? "—"} · 해 짐 ${sky?.sunset ?? "—"}`, `해 높이 ${alt != null ? `${Math.round(alt)}°` : "—"}`],
        say: "해가 높을수록 햇빛 전기가 많이 생겨!",
      };
    }
    case "sea":
      return {
        title: "제주항 바다",
        lines: [`물 높이 ${num(s?.tide_cm, " cm", 0)}`, tideTrendLabel(s?.tide_trend), `수온 ${num(s?.water_temp, "℃")}`],
        say: "바다는 하루에 두 번 숨을 쉬듯 들어왔다 나가.",
      };
    case "mountain":
      return {
        title: "한라산 vs 제주시",
        lines: [`한라산 ${num(h?.temp, "℃")}`, `제주시 ${num(c?.temp, "℃")}`],
        say: "높이 올라갈수록 왜 추워질까? 땅을 눌러 봐!",
      };
    case "space":
      return {
        title: "우주 집(ISS)",
        lines: [iss ? `높이 약 ${Math.round(iss.altitude_km)} km` : "—", iss ? `제주에서 ${kmLabel(distanceKm(JEJU, { lat: iss.lat, lng: iss.lon }))}` : "—", `달 나이 ${num(sky?.moon_age, "일")}`],
        say: "사람이 사는 우주 집이 지금도 지구를 돌고 있어!",
      };
  }
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-[28px] bg-white/95 p-4 shadow-[0_8px_30px_rgba(28,35,39,0.08)] ${className}`}>{children}</section>;
}

export default function PreviewHome() {
  const now = useNow();
  const data = now.status === "ready" ? now.data : null;
  const [topic, setTopic] = useState<TopicId>("wind");
  const t = TOPICS.find((x) => x.id === topic)!;
  const b = bubble(topic, data);
  const [student, setStudent] = useState<StudentClass | null>(null);
  const [diary, setDiary] = useState<DiaryEntry[]>([]);
  useEffect(() => {
    // 이 기기에 저장된 내 자리 · 일기(브라우저에만 있음)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStudent(loadStudent());
    setDiary(loadDiary());
  }, []);
  const onUnsupported = useCallback(() => {}, []);
  const checks = checkPredictions(diary);
  const today = data ? new Date(data.updated_at) : new Date();
  const day = (n: number) => chapterOfDay(new Date(today.getTime() + n * 86400000));
  const lessons = [
    { tag: "어제 탐구", ch: day(-1) },
    { tag: "오늘 탐구", ch: day(0) },
    { tag: "내일 탐구", ch: day(1) },
  ];

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_20%_0%,#fff3dc_0,#fef8ef_35%,#eef6f9_100%)] px-4 py-5">
      <div className="mx-auto grid max-w-7xl gap-4">
        <DemoBanner data={data} />
        <div className="grid gap-4 lg:grid-cols-[230px_minmax(0,1fr)_250px]">
          {/* 왼쪽: 바람귤 + 내 자리 */}
          <aside className="grid content-start gap-4">
            <Card className="grid justify-items-center gap-2 text-center">
              <Mascot size={120} mood="hi" />
              <p className="rounded-2xl bg-[#fff4e2] px-3 py-2 text-sm">
                안녕! 나는 <b>바람귤</b>이야.
                <br />
                오늘 제주를 같이 탐구하자!
              </p>
              {student ? (
                <p className="text-sm">
                  <b>{student.nickname}</b> · {student.name}
                </p>
              ) : (
                <Link href="/diary" className="rounded-full bg-[#ff9f2e] px-4 py-1.5 text-sm font-bold text-white">
                  학급 코드로 들어가기
                </Link>
              )}
            </Card>
            <Card className="grid gap-2">
              <h2 className="text-sm font-bold">이번 달 나의 탐구</h2>
              <div className="grid gap-1.5 rounded-2xl bg-[#ffe9e0] p-3 text-sm">
                <p className="flex justify-between">
                  📓 데이터 일기 <b>{diary.length}일</b>
                </p>
                <p className="flex justify-between">
                  🎯 바람 예측 맞힘{" "}
                  <b>
                    {checks.filter((c) => c.hit).length}/{checks.length}
                  </b>
                </p>
              </div>
              <p className="flex justify-between px-1 text-sm">
                🧩 제주 미래 조각 <b className="text-muted">준비 중</b>
              </p>
            </Card>
          </aside>

          {/* 가운데: 3D 시그니처 */}
          <section className="grid gap-3">
            <div className="flex flex-wrap gap-2" role="group" aria-label="무엇을 볼까요">
              {TOPICS.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  aria-pressed={topic === x.id}
                  onClick={() => setTopic(x.id)}
                  className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-base font-bold shadow-sm transition ${
                    topic === x.id ? "scale-105 text-white" : "bg-white text-ink hover:-translate-y-0.5"
                  }`}
                  style={topic === x.id ? { background: x.color } : undefined}
                >
                  <span aria-hidden="true" className="text-xl">
                    {x.emoji}
                  </span>
                  {x.label}
                </button>
              ))}
            </div>
            <div className="relative h-[460px] overflow-hidden rounded-[32px] shadow-[0_12px_40px_rgba(28,35,39,0.18)] md:h-[560px]">
              <JejuSceneView data={data} viewpoint={t.view} quality="high" layer={t.layer} onUnsupported={onUnsupported} className="h-full" />
              <div className="pointer-events-none absolute left-3 top-3 flex max-w-[min(360px,80%)] items-end gap-2">
                <div className="rounded-3xl bg-white/90 p-3 shadow-lg backdrop-blur" style={{ borderTop: `5px solid ${t.color}` }}>
                  <p className="text-xs font-bold" style={{ color: t.color }}>
                    {t.emoji} {b.title}
                  </p>
                  {b.lines.map((l) => (
                    <p key={l} className="font-mono text-lg font-bold leading-tight">
                      {l}
                    </p>
                  ))}
                  <p className="mt-1 text-sm">🍊 {b.say}</p>
                </div>
              </div>
              <p className="absolute bottom-3 right-3 rounded-full bg-white/80 px-3 py-1 text-xs backdrop-blur">
                {data ? `실제 관측 · ${data.updated_at.slice(11, 16)}` : "불러오는 중…"}
              </p>
            </div>
          </section>

          {/* 오른쪽: 오늘 제주 값 */}
          <aside className="grid content-start gap-4">
            <Card className="grid gap-2">
              <h2 className="text-sm font-bold">지금 제주는</h2>
              {[
                ["🌬️", "바람", num(data?.layers.coast?.wind, " m/s")],
                ["🌡️", "기온", num(data?.layers.coast?.temp, "℃")],
                ["☁️", "하늘", data?.layers.coast?.sky_label ?? "—"],
                ["🏔️", "한라산", num(data?.layers.hallasan?.temp, "℃")],
                ["🌊", "물 높이", num(data?.layers.sea?.tide_cm, " cm", 0)],
                ["🌙", "달 나이", num(data?.layers.sky?.moon_age, "일")],
              ].map(([e, k, v]) => (
                <p key={k} className="flex items-center justify-between rounded-2xl bg-[#f2f7f9] px-3 py-2 text-sm">
                  <span>
                    <span aria-hidden="true">{e}</span> {k}
                  </span>
                  <b className="font-mono">{v}</b>
                </p>
              ))}
              <p className="text-[11px] text-muted">기상청 · 국립해양조사원 · 한국천문연구원</p>
            </Card>
            <Link href="/teacher" className="grid gap-1 rounded-[28px] bg-[#2f3a8f] p-4 text-white shadow-lg">
              <span className="text-xs opacity-80">선생님이신가요?</span>
              <b>👩‍🏫 수업 준비 · 학급 코드 →</b>
            </Link>
          </aside>
        </div>

        {/* 아래: 오늘의 탐구 + 골라 하는 활동 */}
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <Card className="grid gap-3">
            <h2 className="font-bold">
              📖 오늘의 탐구 <span className="text-sm font-normal text-muted">· 제주 자연 교과서 {CHAPTERS.length}장 중</span>
            </h2>
            <div className="grid gap-3 sm:grid-cols-[1fr_1.4fr_1fr]">
              {lessons.map(({ tag, ch }, i) => {
                const main = i === 1;
                return (
                  <Link
                    key={tag}
                    href={`/jeju/${ch.id}`}
                    className={`relative grid content-start gap-2 overflow-hidden rounded-3xl p-4 ${main ? "bg-[#ff8a3d] text-white" : "bg-[#fff1e4]"}`}
                  >
                    <span className={`w-fit rounded-full px-2.5 py-0.5 text-xs font-bold ${main ? "bg-white/25" : "bg-white"}`}>{tag}</span>
                    <span className="text-3xl" aria-hidden="true">
                      {ch.emoji}
                    </span>
                    <b className={main ? "text-lg" : ""}>
                      제{ch.no}장 {ch.title}
                    </b>
                    <span className={`text-sm ${main ? "" : "text-muted"}`}>{ch.question}</span>
                    {main && <span className="mt-1 w-fit rounded-full bg-[#5a2a10] px-4 py-1.5 text-sm font-bold">탐구하기 →</span>}
                    {main && (
                      <span className="absolute -bottom-3 -right-3 opacity-95">
                        <Mascot size={86} mood="wow" spin={false} />
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </Card>
          <Card className="grid gap-3">
            <h2 className="font-bold">🎈 골라서 해 보기</h2>
            <div className="grid grid-cols-3 gap-2">
              {[
                ["/diary", "📓", "데이터 일기"],
                ["/play/iss", "🛰️", "우주 집 잡기"],
                ["/play/windmill", "🌬️", "풍차 돌리기"],
                ["/missions", "🎯", "탐구 미션"],
                ["/labs", "🔬", "연구소"],
                ["/jeju", "📖", "교과서"],
              ].map(([href, e, label]) => (
                <Link key={href} href={href} className="grid justify-items-center gap-1 rounded-3xl bg-[#fff8e6] px-2 py-3 text-center text-sm font-bold hover:bg-[#ffefc7]">
                  <span className="text-2xl" aria-hidden="true">
                    {e}
                  </span>
                  {label}
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </main>
  );
}
