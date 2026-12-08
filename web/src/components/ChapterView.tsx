"use client";

// 도감 한 장. 맨 위에 그 장 그림, 아래는 단계 탭으로 나눠 한 번에 한 단계만 보여 줍니다(스크롤 줄이기).
// 단계: 질문(내 생각 → 오늘 제주 값) → 이야기(나이별 · 이름 붙이기) → 제주 이야기(출처) → 해 보기 → 미래 연결.
// 학습 원칙(예측 → 관찰 → 놀람 → 이름 붙이기)대로, 질문 단계에서 먼저 생각을 적고 나서 이야기로 넘어가요.
import CrewAvatar from "@/components/CrewAvatar";
import ArtCard from "@/components/ArtCard";
import HelperCard from "@/components/HelperCard";
import { CREW_OF_CHAPTER } from "@/data/crew";
import { APPROVED_TOPIC_ART, artSlot } from "@/lib/art";
import { ArrowLeft, ArrowRight, BookOpen, Hand, Lightbulb, MonitorPlay, Plane, Rocket, Square, Tag, Volume2, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { PLACES } from "@/lib/places";
import { useEffect, useState } from "react";
import { useReadAloud } from "@/lib/speech";
import DemoBanner from "@/components/DemoBanner";
import { Cheer, KidCard, WhereBar } from "@/components/kid/KidUI";
import { LAB_COLOR } from "@/components/MissionCard";
import Spark from "@/components/Spark";
import { CHAPTERS, LAYERS } from "@/data/jeju";
import { useNow } from "@/hooks/useNow";
import { AGES, speakable, type AgeKey } from "@/lib/eyeLevel";
import { LAB_ICON, LAYER_ICON } from "@/lib/icons";
import { jejuLive } from "@/lib/jeju";
import { LABS } from "@/lib/labs";
import { markDone } from "@/lib/progress";
import { sunAltitudeAt } from "@/lib/sun";

const STEPS: { label: string; short?: string; icon: LucideIcon }[] = [
  { label: "질문", icon: Lightbulb },
  { label: "이야기", icon: BookOpen },
  { label: "제주 이야기", short: "제주", icon: Tag },
  { label: "해 보기", icon: Hand },
  { label: "미래 연결", short: "미래", icon: Rocket },
];

// 단계마다 바람귤 한마디(중간 응원). 중간 결과를 보여 줘서 끝까지 가게 도와요.
const CHEERS = [
  "정답보다 내 생각이 먼저야. 틀려도 괜찮아!",
  "이야기를 읽었어! 도감에 도장을 찍었어.",
  "벌써 절반을 넘었어. 진짜 제주 이야기야.",
  "이제 직접 해 볼 차례! 거의 다 왔어.",
  "한 장 끝! 오늘 배운 것이 제주의 미래와 이어져.",
];
const ACTIVITY_ART: [string, string][] = [["준비", "step-assemble"], ["세워", "step-build"], ["부채질", "step-feel-wind"], ["바람", "step-feel-wind"], ["자르", "step-experiment"], ["구멍", "step-observe"], ["비교", "step-compare"], ["예측", "step-predict"], ["적어", "step-record"], ["기록", "step-draw-record"], ["그림", "step-draw-record"], ["사진", "step-photograph"], ["찾", "step-locate"], ["표시", "step-locate"], ["관찰", "step-observe"], ["하늘 상태", "step-observe"], ["별", "step-stargaze"], ["우주", "step-stargaze"], ["물", "step-water-experiment"], ["부어", "step-water-experiment"], ["실험", "step-experiment"], ["측정", "step-measure"], ["길이", "step-measure-leaf"], ["곤충", "step-observe-insect"], ["소리", "step-listen-nature"], ["모아", "step-collect-rocks"], ["쌓", "step-build"], ["분류", "step-sort"], ["조사", "step-research"], ["검색", "step-search-online"], ["설명", "step-explain-chart"], ["발표", "step-present"], ["가족", "step-share"], ["이야기", "step-share"]];
const activityArtFor = (text: string) => ACTIVITY_ART.find(([word]) => text.includes(word))?.[1] ?? "step-observe";

export default function ChapterView({ id }: { id: string }) {
  const idx = CHAPTERS.findIndex((c) => c.id === id);
  const c = CHAPTERS[idx];
  const now = useNow();
  const data = now.status === "ready" ? now.data : null;
  const sun = data ? sunAltitudeAt(data.updated_at) : null;
  const live = jejuLive(c.live, data, sun);
  const [age, setAge] = useState<AgeKey>("g34");
  const [guess, setGuess] = useState("");
  const [step, setStep] = useState(0);
  const layer = LAYERS.find((l) => l.id === c.layer)!;
  const prev = CHAPTERS[idx - 1];
  const next = CHAPTERS[idx + 1];
  const color = LAB_COLOR[c.lab];
  const place = PLACES.find((pl) => pl.chapter === c.id); // 이 장과 이어진 3D 장소(있으면)
  const LayerIcon = LAYER_ICON[c.layer];
  const LabIcon = LAB_ICON[c.lab];

  const go = (n: number) => {
    if (n >= 1) markDone("chapter", c.id); // 질문 다음 단계로 가면 도감에 도장(이 기기에만)
    setStep(n);
  };

  const read = useReadAloud();
  // read 객체 전체를 넣으면 말하기 시작한 직후 상태가 바뀌며 바로 멈춰 버려 read.stop만 넣습니다.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => read.stop(), [step, age, read.stop]); // 단계 · 나이가 바뀌면 읽던 소리도 멈춰요
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => () => read.stop(), [read.stop]); // 화면을 나가면 멈춰요

  return (
    <main className="min-h-screen bg-[#f7f2ea] px-4 py-5">
      <div className="mx-auto grid min-w-0 max-w-3xl gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <WhereBar trail={[{ label: "제주 자연 도감", href: "/jeju" }, { label: layer.title, icon: LayerIcon }, { label: `제${c.no}장` }]} />
          <span className="flex flex-wrap gap-2">
            {place && (
              <Link href={`/map?place=${place.id}`} className="flex min-h-11 items-center gap-1.5 rounded-full bg-[#5a2e14] px-3 py-1.5 text-sm font-bold text-white shadow-sm">
                <Plane size={16} aria-hidden="true" /> 3D로 날아가기
              </Link>
            )}
            <Link href={`/lesson/jeju/${c.id}`} className="flex min-h-11 items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-bold shadow-sm">
              <MonitorPlay size={16} className="text-[#ff8a3d]" aria-hidden="true" /> 큰 화면으로 수업하기
            </Link>
          </span>
        </div>

        {/* 맨 위: 그 장 그림 + 제목 + 큰 질문 */}
        <header className="relative overflow-hidden rounded-[28px] bg-white shadow-[0_6px_0_rgba(232,98,26,0.08)]">
          <ArtCard slot={APPROVED_TOPIC_ART[c.id] ?? artSlot("chapter", c.id)} fallback={`/jeju/${c.id}.svg`} emoji={c.emoji} className="h-[clamp(130px,28dvh,250px)] w-full" />
          <div className="grid gap-1 p-4">
            <CrewAvatar id={CREW_OF_CHAPTER[c.id] ?? "sprout"} size={48} />
            <p className="flex items-center gap-1.5 text-xs font-bold" style={{ color }}>
              <LabIcon size={14} aria-hidden="true" /> 제{c.no}장 · {LABS[c.lab].title}
            </p>
            <h1 className="text-2xl font-extrabold sm:text-3xl">{c.title}</h1>
            <p className="text-lg">
              <span aria-hidden="true">🤔</span> {c.question}
            </p>
          </div>
        </header>
        <DemoBanner data={data} />

        {/* 단계 탭 */}
        <div role="tablist" aria-label="탐구 단계" className="grid grid-cols-5 gap-1 rounded-full bg-white p-1 shadow-sm">
          {STEPS.map((s, i) => (
            <button
              key={s.label}
              type="button"
              role="tab"
              aria-selected={step === i}
              onClick={() => go(i)}
              className={`flex min-h-11 items-center justify-center gap-1 rounded-full px-1 py-2 text-xs font-bold sm:text-sm ${step === i ? "bg-[#ff8a3d] text-white" : i < step ? "text-[#e8621a]" : "text-muted"}`}
            >
              <s.icon size={15} aria-hidden="true" className="hidden shrink-0 sm:block" />
              <span className="truncate sm:hidden">{s.short ?? s.label}</span>
              <span className="hidden truncate sm:inline">{s.label}</span>
            </button>
          ))}
        </div>

        <KidCard key={step} className="swap-in grid min-h-[220px] content-start gap-3 p-5" role="tabpanel" aria-label={STEPS[step].label}>
          {step === 0 && (
            <>
              <h2 className="text-lg font-extrabold">먼저 내 생각</h2>
              <p className="text-sm text-muted">아래 오늘 제주 값을 보고 내 생각을 먼저 적어 보세요. 틀려도 괜찮아요.</p>
              <input value={guess} onChange={(e) => setGuess(e.target.value)} maxLength={60} placeholder="내 생각을 짧게 적어 봐요 (안 적어도 돼요)" aria-label="내 생각" className="rounded-2xl border border-[#f0d9c8] px-3 py-2" />
              {live && (
                <div className="grid gap-1 rounded-2xl bg-[#fff3e6] p-3">
                  <p className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
                    <span>오늘 제주에서는 · {live.label}</span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-[#e8621a]">
                      {data?.demo ? "데모(지난 실제 값)" : "실제 관측"}
                    </span>
                  </p>
                  <p className="text-xl font-bold" style={{ color }}>
                    {live.value}
                  </p>
                  {live.series && <Spark series={live.series} />}
                  {live.note && <p className="text-xs text-muted">{live.note}</p>}
                </div>
              )}
            </>
          )}

          {step === 1 && (
            <>
              {guess && <p className="text-sm text-muted">내 생각: {guess}</p>}
              <div className="flex flex-wrap gap-1" role="group" aria-label="누가 읽을까요">
                {AGES.map((a) => (
                  <button key={a.key} type="button" aria-pressed={age === a.key} onClick={() => setAge(a.key)} className={`rounded-full px-3 py-1 text-xs font-bold ${age === a.key ? "bg-[#5a2e14] text-white" : "bg-[#fff3e6]"}`}>
                    {a.label}
                  </button>
                ))}
              </div>
              <p className="text-xs font-bold text-[#e8621a]">탐구 질문 · {c.question}</p>
              <p className={age === "k" ? "text-xl leading-relaxed" : "text-lg leading-relaxed"}>{c.story[age]}</p>
              <button
                type="button"
                onClick={() => read.toggle("story", speakable(c.story[age]))}
                className="flex w-fit items-center gap-1.5 rounded-full bg-[#fff3e6] px-3 py-1 text-xs font-bold"
              >
                {read.speakingId === "story" ? (
                  <>
                    <Square size={14} aria-hidden="true" /> 정지
                  </>
                ) : (
                  <>
                    <Volume2 size={14} aria-hidden="true" /> 읽어 주기
                  </>
                )}
              </button>
              {age !== "k" && (
                <div className="grid gap-0.5 rounded-2xl bg-[#fff3e6] p-3 text-sm">
                  <span className="text-xs font-bold text-[#e8621a]">핵심 요약 · 과학 이름 붙이기</span>
                  <b>{c.science}</b>
                </div>
              )}
              {age !== "k" && <HelperCard kind="book" mascot={CREW_OF_CHAPTER[c.id] ?? "sprout"} topic={c.title} facts={[c.story[age], `이름 붙이기: ${c.science}`, c.jejuFacts[0]].filter(Boolean)} />}
            </>
          )}

          {step === 2 && (
            <>
              <h2 className="text-lg font-extrabold">제주 자연 특징 · 연관성</h2>
              <ul className="grid list-disc gap-1.5 pl-5 text-sm sm:text-base">
                {c.jejuFacts.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              <div className="grid gap-1 rounded-2xl bg-[#fff3e6] p-3 text-sm">
                <span className="text-xs font-bold text-[#e8621a]">오늘의 관찰 포인트</span>
                <p><b>핵심 질문:</b> {c.question}</p>
                <p><b>과학 개념:</b> {c.science}</p>
                <p className="text-xs text-muted">이어지는 해 보기 활동: {c.activity.title} ({c.activity.minutes}분)</p>
              </div>
              <details className="text-xs text-muted">
                <summary className="cursor-pointer">출처 보기</summary>
                <ul className="grid gap-1 pt-1">
                  {c.sources.map((s) => (
                    <li key={s.url}>
                      <a href={s.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                        {s.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </details>
            </>
          )}

          {step === 3 && (
            <>
              <h2 className="text-lg font-extrabold">
                {c.activity.title} <span className="text-sm font-normal text-muted">({c.activity.minutes}분)</span>
              </h2>
              <ol className={`grid gap-3 ${c.activity.steps.length === 1 ? "grid-cols-1" : c.activity.steps.length === 2 ? "grid-cols-2" : c.activity.steps.length === 3 ? "grid-cols-3" : c.activity.steps.length === 4 ? "grid-cols-2" : "grid-cols-3"}`}>
                {c.activity.steps.map((s, i) => (
                  <li key={s} className="grid min-h-[210px] content-start gap-2 rounded-3xl bg-[#fff8ee] p-3 text-xs leading-relaxed shadow-[0_5px_16px_rgba(28,35,39,0.06)] sm:min-h-[230px] sm:p-4 sm:text-sm"><span className="grid h-8 w-8 place-items-center rounded-full bg-[#ff8a3d] font-bold text-white">{i + 1}</span><span className="grid h-24 place-items-center rounded-2xl bg-[#fff3e6] sm:h-28"><img src={`/cards/activity/${activityArtFor(s)}.webp`} alt="" className="h-full w-full object-contain" /></span><span>{s}</span>
                  </li>
                ))}
              </ol>
              <p className="rounded-2xl bg-[#fff3e6] p-3 text-sm">
                <b className="text-[#e8621a]">가족과 함께 · </b>집에 가서 오늘 알게 된 것을 가족에게 한 가지 말해 봐요.
              </p>
            </>
          )}

          {step === 4 && (
            <>
              <h2 className="text-lg font-extrabold" style={{ color }}>
                미래 연결
              </h2>
              <p>{c.future}</p>
              <p className="text-sm text-muted">이어지는 일 · {c.career}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                {c.related?.map((r) => (
                  <Link key={r.href} href={r.href} className="rounded-full bg-[#fff3e6] px-3 py-1.5 text-sm font-bold">
                    {r.label} →
                  </Link>
                ))}
                <Link href={`/labs/${c.lab}`} className="flex items-center gap-1.5 rounded-full bg-[#fff3e6] px-3 py-1.5 text-sm font-bold">
                  <LabIcon size={14} aria-hidden="true" style={{ color }} /> {LABS[c.lab].title} →
                </Link>
              </div>
            </>
          )}
        </KidCard>

        <Cheer>{CHEERS[step]}</Cheer>

        {/* 이전 / 다음 단추 */}
        <div className="flex items-center justify-between gap-2">
          <button type="button" onClick={() => go(step - 1)} disabled={step === 0} className="flex min-h-11 items-center gap-1 rounded-full bg-white px-4 py-2 text-sm font-bold shadow-sm disabled:opacity-40">
            <ArrowLeft size={16} aria-hidden="true" /> 이전
          </button>
          <span className="text-sm text-muted">
            {step + 1} / {STEPS.length}
          </span>
          {step < STEPS.length - 1 ? (
            <button type="button" onClick={() => go(step + 1)} className="flex min-h-11 items-center gap-1 rounded-full bg-[#ff8a3d] px-5 py-2 text-sm font-bold text-white">
              {step === 0 ? "이야기 열기" : "다음"} <ArrowRight size={16} aria-hidden="true" />
            </button>
          ) : next ? (
            <Link href={`/jeju/${next.id}`} className="flex items-center gap-1 rounded-full bg-[#5a2e14] px-4 py-2 text-sm font-bold text-white">
              다음 장 <ArrowRight size={16} aria-hidden="true" />
            </Link>
          ) : (
            <Link href="/jeju" className="rounded-full bg-[#5a2e14] px-4 py-2 text-sm font-bold text-white">
              도감으로
            </Link>
          )}
        </div>

        <nav aria-label="다른 장" className="grid grid-cols-2 gap-2 border-t border-[#eadfce] pt-3 text-sm text-muted">
          {prev ? (
            <Link href={`/jeju/${prev.id}`} className="truncate underline-offset-2 hover:underline">
              ← 제{prev.no}장 {prev.title}
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link href={`/jeju/${next.id}`} className="col-start-2 truncate text-right underline-offset-2 hover:underline">
              제{next.no}장 {next.title} →
            </Link>
          )}
        </nav>
      </div>
    </main>
  );
}
