"use client";

// 📓 나의 탐구 노트(데이터 일기, 핵심 혁신 4). "기록 먼저" 구성, 연령(유아 · 저학년 · 고학년)에 맞춰:
// - 유아: 그림 단추 두 번(하늘 · 느낌)만 고르면 끝. 글쓰기 없음. 고를 때마다 짧은 응원.
// - 저학년: 하늘 · 느낌 · 내일 바람 예측(고르기), 한 줄 쓰기는 하고 싶을 때만.
// - 고학년: 하늘 · 느낌 · 한 줄 · 예측 + 일주일 그래프 · 자연이 채점한 예측 · 규칙 찾기.
// 맨 위 나의 기록(이번 주 도장 달력 · 며칠째 · 바람 예측 맞힘) → 오늘 쓰기(한 카드씩 넘기기).
// 기록은 이 기기에만 저장합니다(이름 · 위치 없음).
import { useProfileMate } from "@/hooks/useMate";
import type { CrewId } from "@/data/crew";
import { CalendarDays, ChartColumn, Droplets, List, Mountain, Moon, NotebookPen, Pencil, Printer, Satellite, Search, Target, Thermometer, Wind, Waves } from "lucide-react";
import { useEffect, useState } from "react";
import ClassBox from "@/components/ClassBox";
import DemoBanner from "@/components/DemoBanner";
import ArtCard from "@/components/ArtCard";
import { AgeSwitch, Cheer, InlineIcon, KidCard, KidPage, KidTabs, PageHead, StateBox, useAgeBand as useAge, WhereBar } from "@/components/kid/KidUI";
import HelperCard from "@/components/HelperCard";
import { artSlot } from "@/lib/art";
import type { Band } from "@/lib/ageBand";
import WeekChart from "@/components/WeekChart";
import { useNow } from "@/hooks/useNow";
import {
  FEEL_CHOICES,
  NOTE_MAX,
  PREDICT_CHOICES,
  SKY_CHOICES,
  VALUE_META,
  checkPredictions,
  entryDate,
  findClues,
  loadDiary,
  diarySteps,
  makeEntry,
  removeEntry,
  saveDiary,
  shortDate,
  upsertEntry,
  valuesFromNow,
  weekSeries,
  type DiaryEntry,
  type FeelKey,
  type PredictKey,
  type SkyKey,
} from "@/lib/diary";
import { num } from "@/lib/format";
import { kstDate, loadPlayLog, streakDays, weekDates, type PlayLog } from "@/lib/progress";
import Link from "next/link";
import CrewBubble from "@/components/CrewBubble";

const CHARTS = VALUE_META.filter((m) => ["temp", "wind", "hallasan_temp", "moon_age"].includes(m.key));
const WEEK = ["일", "월", "화", "수", "목", "금", "토"];

const VALUE_ICON = { temp: Thermometer, wind: Wind, humidity: Droplets, hallasan_temp: Mountain, water_temp: Waves, moon_age: Moon } as const;

function Choice<K extends string>({ items, value, onChange, name, big = false }: { items: readonly { key: K; label: string; emoji?: string }[]; value: K | null; onChange: (k: K) => void; name: string; big?: boolean }) {
  return (
    <div role="radiogroup" aria-label={name} className={`flex gap-2 ${big ? "flex-nowrap overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible" : "flex-wrap"}`}>
      {items.map((item) => {
        const on = value === item.key;
        return (
          <button
            key={item.key}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(item.key)}
            className={`shrink-0 font-bold shadow-sm transition ${big ? "grid min-h-14 min-w-[4.4rem] justify-items-center gap-0.5 rounded-[18px] px-2 py-1 text-sm sm:min-h-22 sm:min-w-24 sm:rounded-[20px] sm:px-4 sm:py-3 sm:text-lg" : "rounded-full px-4 py-2"} ${on ? "bg-[#ff8a3d] text-white" : "bg-white hover:-translate-y-0.5"}`}
          >
            {item.emoji && <span aria-hidden="true" className={big ? "text-2xl sm:text-4xl" : ""}>{item.emoji} </span>}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

type Pick = { sky: SkyKey | null; feel: FeelKey | null; note: string; predict_wind: PredictKey | null };

// 고를 때마다 바로 나오는 짧은 응원(기다리지 않게, 2줄 이내)
const CHEER = {
  sky: "와, 하늘을 잘 봤구나!",
  feel: "몸으로 느낀 것도 멋진 관찰이야!",
  note: "한 줄 기록, 연구원 같아!",
  predict: "좋은 예측! 내일 자연이 채점해 줄 거야.",
} as const;

/** 오늘 쓰기: 질문을 한 카드씩 넘겨요. 오늘 이미 적었다면 그 내용으로 시작합니다(고쳐 쓰기). 연령에 따라 질문 수가 달라요. */
function TodayForm({ initial, onSave, message, age, mate }: { initial?: DiaryEntry; onSave: (pick: Pick) => void; message: string; age: Band; mate: CrewId | null }) {
  const [sky, setSky] = useState<SkyKey | null>(initial?.sky ?? null);
  const [feel, setFeel] = useState<FeelKey | null>(initial?.feel ?? null);
  const [note, setNote] = useState(initial?.note ?? "");
  const [predict, setPredict] = useState<PredictKey | null>(initial?.predict_wind ?? null);
  const [step, setStep] = useState(0);
  const big = age !== "g34" && age !== "g56";
  const all = [
    { id: "sky", title: big ? "창밖 하늘, 어때?" : "창밖 하늘은 어때요?", done: sky !== null, body: <Choice name="하늘" items={SKY_CHOICES} value={sky} onChange={setSky} big={big} /> },
    { id: "feel", title: big ? "바깥 공기는 어떤 느낌이야?" : "바깥 공기는 어떤 느낌이에요?", done: feel !== null, body: <Choice name="느낌" items={FEEL_CHOICES} value={feel} onChange={setFeel} big={big} /> },
    {
      id: "note",
      done: note.trim().length > 0,
      title: (age === "all" || age === "g12") ? `하고 싶으면 한 줄 적어 봐 (${note.length}/${NOTE_MAX})` : `오늘 알게 된 것 한 줄 (${note.length}/${NOTE_MAX})`,
      body: (
        <>
          <input value={note} maxLength={NOTE_MAX} onChange={(e) => setNote(e.target.value)} placeholder="예: 한라산 꼭대기는 영하였어요" aria-label="오늘 알게 된 것 한 줄" className="rounded-2xl border border-[#f1e6d8] bg-white px-4 py-3" />
          <span className="text-xs text-muted">이름이나 사는 곳은 적지 않아요.</span>
        </>
      ),
    },
    { id: "predict", title: big ? "내일 이맘때 바람은 어떨까?" : "내일 이맘때 바람은? (내일 일기에서 실제 값으로 채점해요)", done: predict !== null, body: <Choice name="내일 바람 예측" items={PREDICT_CHOICES} value={predict} onChange={setPredict} big={big} /> },
  ] as const;
  const steps = diarySteps(age === "all" ? "low" : age === "k" ? "kid" : age === "g12" ? "low" : "high").map((id) => all.find((s) => s.id === id)!);
  const last = step === steps.length - 1;
  return (
    <div className="grid gap-3">
      <div className="flex items-center gap-1.5" aria-hidden="true">
        {steps.map((_, i) => (
          <span key={i} className={`h-2 flex-1 rounded-full ${i <= step ? "bg-[#ff8a3d]" : "bg-[#f1e6d8]"}`} />
        ))}
      </div>
      <div className="note-paper relative grid gap-2 rounded-3xl py-3 pl-9 pr-3 shadow-sm sm:gap-3 sm:py-5 sm:pl-12 sm:pr-4">
        <span className="absolute -top-2 left-1/2 -translate-x-1/2 -rotate-2 rounded-sm bg-[#ffd98a]/85 px-3 py-0.5 text-xs font-bold text-[#7a4a10] shadow-sm" aria-hidden="true">
          {shortDate(initial?.date ?? kstDate(new Date()))}
        </span>
        <p className="text-xs font-bold text-[#e0661a]">
          {step + 1} / {steps.length}
        </p>
        <p className={big ? "text-base font-extrabold sm:text-2xl" : "text-base font-bold sm:text-lg"}>{steps[step].title}</p>
        {steps[step].body}
        {steps[step].done && mate && <Cheer crew={mate}>{CHEER[steps[step].id]}</Cheer>}
      </div>
      <div className="grid grid-cols-2 items-center gap-2">
        <button type="button" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0} className={`rounded-full bg-white px-3 font-bold shadow-sm disabled:opacity-40 ${big ? "min-h-11 text-sm sm:min-h-14 sm:text-lg" : "py-2"}`}>
          ← 이전
        </button>
        {last ? (
          <button type="button" onClick={() => onSave({ sky, feel, note: age === "k" ? "" : note, predict_wind: age === "k" ? null : predict })} className={`rounded-full bg-[#ff8a3d] px-3 font-bold text-white ${big ? "min-h-11 text-sm sm:min-h-14 sm:text-lg" : "py-2"}`}>
            {initial ? "오늘 일기 고쳐 쓰기" : big ? "다 했어! 붙이기" : "오늘 일기 적기"}
          </button>
        ) : (
          <button type="button" onClick={() => setStep((s) => s + 1)} className={`rounded-full bg-[#5a2a10] px-3 font-bold text-white ${big ? "min-h-11 text-sm sm:min-h-14 sm:text-lg" : "py-2"}`}>
            다음 →
          </button>
        )}
        {message && mate && <div className="col-span-2"><Cheer crew={mate}>{message}</Cheer></div>}
      </div>
    </div>
  );
}

export default function DiaryPage() {
  const mate = useProfileMate();
  const [plays, setPlays] = useState<PlayLog[]>([]);
  useEffect(() => {
    // 이 기기에만 있는 놀이 기록이라 화면이 뜬 뒤에 읽어요.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPlays(loadPlayLog());
  }, []);
  const now = useNow();
  const data = now.status === "ready" ? now.data : null;
  const [list, setList] = useState<DiaryEntry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [message, setMessage] = useState("");
  const [age] = useAge();
  const big = age !== "high";

  useEffect(() => {
    // 저장소(localStorage)는 브라우저에만 있어서 화면이 뜬 뒤에 읽습니다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setList(loadDiary());
    setLoaded(true);
  }, []);

  const today = data ? entryDate(data, new Date()) : null;
  const todays = today ? list.find((e) => e.date === today) : undefined;
  const values = data ? valuesFromNow(data) : null;
  const endDate = today ?? list[list.length - 1]?.date ?? null;
  const checks = checkPredictions(list);
  const clues = findClues(list);
  const dates = list.map((e) => e.date);
  const week = endDate ? weekDates(endDate) : [];
  const streak = endDate ? streakDays(dates, endDate) : 0;

  const save = (pick: Pick) => {
    if (!data) return;
    const next = upsertEntry(list, makeEntry(data, new Date(), pick));
    setList(next);
    setMessage(saveDiary(next) ? "오늘 일기 붙였어! 내일 또 만나요." : "이 브라우저에서는 저장할 수 없어요(개인 정보 보호 모드인지 확인해 주세요). 화면을 닫으면 사라져요.");
  };

  const remove = (date: string) => {
    if (!window.confirm(`${shortDate(date)} 일기를 지울까요?`)) return;
    const next = removeEntry(list, date);
    setList(next);
    saveDiary(next);
  };

  return (
    <KidPage>
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <WhereBar trail={[]} back="/" big={big} />
        <AgeSwitch />
      </div>
      <PageHead
        icon={NotebookPen}
        crew={mate}
        theme="diary"
        title="나의 탐구 노트"
        sub={big ? undefined : "하루에 한 번, 비슷한 시각에 오늘의 제주를 적어요. 일주일이 모이면 나만의 규칙을 찾아봐요."}
        say={todays ? "오늘 일기 다 적었네! 내일 또 보자." : age === "kid" ? "하늘 보고, 그림 두 개만 골라 봐!" : "오늘 제주는 어땠어? 같이 적어 보자!"}
        right={
          <button type="button" onClick={() => window.print()} className="rounded-full bg-white px-4 py-1.5 text-sm font-bold shadow-sm">
            <InlineIcon icon={Printer} color="currentColor" />인쇄
          </button>
        }
      />
      <DemoBanner data={data} />
      <ArtCard slot="banner-diary" alt="나의 탐구 노트" className="aspect-[3/1] w-full rounded-2xl" />

      <KidTabs
        label="탐구 노트 칸"
        tabs={[
          { id: "today", emoji: "✏️", label: "오늘", panel: (
            <>
          <KidCard className="grid gap-2 !p-3 print:hidden sm:!p-4" aria-labelledby="today-h">
            <h2 id="today-h" className="text-base font-bold sm:text-lg">
              <InlineIcon icon={Pencil} />오늘 일기 {today && <span className="text-sm font-normal text-muted sm:text-base">· {shortDate(today)}</span>}
            </h2>
            {now.status === "loading" && <StateBox kind="loading" title="오늘의 제주를 불러오는 중이에요…" />}
            {now.status === "error" && <StateBox kind="error" title="오늘 값을 받지 못했어요" detail="잠시 뒤에 다시 열어 주세요." />}
            {values && (
              <div className="grid min-w-0 gap-3 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:items-start">
                <div className="min-w-0">
                  <div className="mb-2 flex items-center gap-2">
                    <Satellite className="h-5 w-5 shrink-0 text-[var(--color-space)]" aria-hidden="true" />
                    <p className="text-sm font-bold sm:text-base">오늘 제주의 값 <span className="text-xs font-normal text-muted sm:text-sm">· 제주의 관측자료가 자동으로 기록돼요.</span></p>
                    <p className="hidden">오늘 제주의 값 (자동으로 적혀요)</p>
                  </div>
                  <dl className="flex gap-1.5 overflow-x-auto pb-1 md:grid md:grid-cols-2 md:overflow-visible md:pb-0 lg:grid-cols-3">
                    {VALUE_META.map((m) => (
                      <div key={m.key} className="grid shrink-0 gap-0.5 rounded-xl bg-[#f2f7f9] px-2.5 py-2 md:shrink" style={{ color: m.color }}>
                        <dt className="flex items-center gap-1 text-[10px] text-muted sm:text-[11px]"><span aria-hidden="true">{(() => { const Icon = VALUE_ICON[m.key]; return <Icon className="h-3.5 w-3.5" />; })()}</span>{m.label}</dt>
                        <dd className="whitespace-nowrap font-mono text-sm font-extrabold sm:text-lg">{num(values[m.key], ` ${m.unit}`, m.digits)}</dd>
                      </div>
                    ))}
                  </dl>
                  {data && <p className="mt-1 hidden text-xs text-muted sm:block">출처: 기상청 · 국립해양조사원 · 한국천문연구원 ({data.updated_at.slice(11, 16)}). — 는 받지 못한 값이에요.</p>}
                  {data?.demo && <p className="mt-0.5 text-[11px] text-muted sm:text-xs">데모 데이터는 {data.demo.recorded} 날짜로 적혀요.</p>}
                </div>
                <div className="grid min-w-0 gap-2">
                  {loaded && <TodayForm mate={mate} key={`${age}-${todays?.date ?? "new"}`} initial={todays} onSave={save} message={message} age={age === "kid" ? "k" : age === "low" ? "g12" : "g34"} />}
                </div>
              </div>
            )}
          </KidCard>
          {todays && mate && (
            <KidCard className="grid gap-2 print:hidden">
              <h2 className="text-lg font-bold">
                <InlineIcon icon={Pencil} />오늘 관찰 한마디
              </h2>
              <HelperCard
                kind="note"
                mascot={mate}
                topic={`${shortDate(todays.date)} 관찰`}
                facts={[
                  `기온 ${num(todays.values.temp, "℃")}, 바람 ${num(todays.values.wind, " m/s")}, 한라산 ${num(todays.values.hallasan_temp, "℃")}`,
                  `하늘: ${SKY_CHOICES.find((x) => x.key === todays.sky)?.label ?? "안 적음"}, 느낌: ${FEEL_CHOICES.find((x) => x.key === todays.feel)?.label ?? "안 적음"}`,
                ]}
              />
            </KidCard>
          )}
            </>
          ) },
          { id: "week", emoji: "📊", label: "이번 주", panel: (
            <>
      <KidCard className="grid gap-3 print:hidden" aria-labelledby="me-h">
        <h2 id="me-h" className="font-bold">
          <InlineIcon icon={CalendarDays} />나의 기록
        </h2>
        <div className="grid gap-3 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <ol className="grid grid-cols-7 gap-1.5" aria-label="이번 주 일기">
            {week.map((d) => {
              const on = dates.includes(d);
              return (
                <li key={d} className={`grid justify-items-center gap-1 rounded-2xl py-2 text-xs ${d === today ? "bg-[#fff4e2] ring-2 ring-[#ff8a3d]" : "bg-[#f7f9fa]"}`}>
                  <span className="text-muted">{WEEK[new Date(`${d}T00:00:00Z`).getUTCDay()]}</span>
                  <span className={`flex h-8 w-8 items-center justify-center rounded-full font-bold ${on ? "bg-[#ff8a3d] text-white" : "border-2 border-dashed border-[#f1e6d8] text-muted"}`}>{on ? "✓" : Number(d.slice(8))}</span>
                  <span className="sr-only">{on ? "적었어요" : "안 적었어요"}</span>
                </li>
              );
            })}
          </ol>
          <div className="grid grid-cols-2 gap-2">
            <p className="grid content-center rounded-2xl bg-[#ffe9e0] p-3 text-center">
              <span className="text-xs text-muted">이어서 적은 날</span>
              <b className="text-2xl">{streak}일</b>
            </p>
            <p className="grid content-center rounded-2xl bg-[#f2f7f9] p-3 text-center">
              <span className="text-xs text-muted">바람 예측 맞힘</span>
              <b className="text-2xl">
                {checks.filter((c) => c.hit).length}/{checks.length}
              </b>
            </p>
          </div>
        </div>
      </KidCard>
              {!big && (
                <>
          <KidCard className="grid gap-3" aria-labelledby="week-h">
            <h2 id="week-h" className="text-lg font-bold">
              <InlineIcon icon={ChartColumn} />일주일 그래프
            </h2>
            {loaded && list.length === 0 ? (
              <p className="rounded-2xl border-2 border-dashed border-[#f1e6d8] p-4 text-muted">아직 일기가 없어요. 오늘부터 적으면 매일 막대가 하나씩 생겨요.</p>
            ) : (
              endDate && (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
                  {CHARTS.map((m) => (
                    <WeekChart key={m.key} title={m.label} unit={m.unit} color={m.color} digits={m.digits} points={weekSeries(list, m.key, endDate)} />
                  ))}
                </div>
              )
            )}
          </KidCard>

          {checks.length > 0 && (
            <KidCard className="grid gap-2" aria-labelledby="check-h">
              <h2 id="check-h" className="text-lg font-bold">
                <InlineIcon icon={Target} />자연이 채점한 내 바람 예측
              </h2>
              <p className="text-sm text-muted">
                맞힌 횟수 {checks.filter((c) => c.hit).length} / {checks.length}. 바람 차이가 1 m/s 보다 작으면 &ldquo;비슷해요&rdquo;로 봐요.
              </p>
              <ul className="grid gap-1 text-sm">
                {checks.slice(-7).map((c) => (
                  <li key={c.date}>
                    {c.hit ? "⭕" : "❌"} {shortDate(c.date)}: 예측 &ldquo;{PREDICT_CHOICES.find((p) => p.key === c.predicted)?.label}&rdquo; → 실제 {c.wind_before.toFixed(1)} → {c.wind_after.toFixed(1)} m/s
                  </li>
                ))}
              </ul>
            </KidCard>
          )}

          <KidCard className="grid gap-2" aria-labelledby="clue-h">
            <h2 id="clue-h" className="text-lg font-bold">
              <InlineIcon icon={Search} />규칙 찾기
            </h2>
            {clues.length === 0 ? (
              <p className="text-muted">3일 이상 적으면 내 기록에서 찾은 단서와 질문이 나타나요.</p>
            ) : (
              <ul className="grid list-disc gap-2 pl-5">
                {clues.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            )}
            <p className="text-sm">
              💡 <b>내가 찾은 규칙:</b> ______________________________
            </p>
            <p className="text-sm text-muted">🔭 미래 연결: 날마다 같은 시각에 재고 기록하는 일은 기상 연구원과 에너지 연구원이 가장 먼저 하는 일이에요. 기록이 쌓여야 내일을 예측할 수 있거든요.</p>
          </KidCard>
                </>
              )}
            </>
          ) },
          { id: "class", emoji: "🏫", label: "학급", panel: <ClassBox today={todays} /> },
          { id: "more", emoji: "📚", label: "모아보기", panel: (
            <>
          <KidCard className="grid gap-2">
            <h2 className="text-lg font-bold">
              <InlineIcon icon={Wind} />
              놀이터에서 알아낸 것
            </h2>
            <ArtCard slot="diary-collection" className="h-20 w-28 rounded-xl print:hidden" />
            {mate && <CrewBubble id={mate} size={64} face lines={["놀이에서 알아낸 걸 모아 뒀어!", "어제랑 오늘, 뭐가 달라졌을까?"]} />}
            {plays.length === 0 ? (
              <p className="text-sm font-light text-muted">
                <Link href="/play/windmill" className="font-medium text-[#e8621a] underline-offset-2 hover:underline">풍차 돌리기</Link>나{" "}
                <Link href="/play/iss" className="font-medium text-[#e8621a] underline-offset-2 hover:underline">우주 집 잡기</Link>를 하고 &lsquo;탐구 노트에 적기&rsquo;를 누르면 여기에 모여요.
              </p>
            ) : (
              <ul className="grid gap-1.5">
                {plays.slice(0, 6).map((l, i) => (
                  <li key={`${l.date}-${l.game}`} className="rise-in flex items-center gap-2 rounded-xl bg-[#fff8ee] px-3 py-2 text-sm" style={{ "--d": `${i * 50}ms` } as React.CSSProperties}>
                    <ArtCard slot={artSlot("note", `play-${l.game}`)} emoji={l.game === "iss" ? "🛰️" : "🌬️"} className="h-9 w-9 shrink-0 rounded-lg" emojiClass="text-xl" bg="#fff" />
                    <InlineIcon icon={l.game === "iss" ? Satellite : Wind} size={16} />
                    <span className="text-xs text-muted">{l.date.slice(5).replace("-", "/")}</span>
                    <b className="font-medium">{l.result}</b>
                  </li>
                ))}
              </ul>
            )}
          </KidCard>
      {list.length > 0 && (
        <KidCard className="grid gap-2" aria-labelledby="list-h">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="list-h" className="text-lg font-bold">
              <InlineIcon icon={List} />내 일기 ({list.length}일)
            </h2>
            <span className="rounded-full bg-[#fff4e2] px-3 py-1 text-xs font-bold text-[#e8621a]">
              예측 맞힘 {checks.filter((c) => c.hit).length}/{checks.length}회
            </span>
          </div>
          <ul className="grid gap-2">
            {[...list].reverse().map((e, i) => {
              const s = SKY_CHOICES.find((x) => x.key === e.sky);
              const f = FEEL_CHOICES.find((x) => x.key === e.feel);
              return (
                <li key={e.date} className="art-card rise-in flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-[#f7f9fa] px-3 py-2 text-sm" style={{ "--d": `${Math.min(i, 8) * 50}ms` } as React.CSSProperties}>
                  <ArtCard slot={artSlot("note", `sky-${e.sky ?? "none"}`)} emoji={s?.emoji ?? "📝"} alt={s?.label ?? ""} className="h-12 w-12 shrink-0 rounded-xl print:hidden" emojiClass="text-2xl" bg="#fff" />
                  <b>{shortDate(e.date)}</b>
                  {e.demo && <span className="rounded-full bg-[#fff4e2] px-2 text-xs">데모</span>}
                  <span>{s ? `${s.emoji} ${s.label}` : "하늘 —"}</span>
                  <span>{f ? `${f.emoji} ${f.label}` : ""}</span>
                  <span className="font-mono">
                    {num(e.values.temp, "℃")} · {num(e.values.wind, " m/s")}
                  </span>
                  {e.note && <span className="min-w-0 flex-1">“{e.note}”</span>}
                  <button type="button" onClick={() => remove(e.date)} className="ml-auto text-xs text-muted underline print:hidden">
                    지우기
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="text-xs text-muted print:hidden">일기는 이 기기(브라우저)에만 저장돼요. 다른 기기에서는 보이지 않아요.</p>
        </KidCard>
      )}
            </>
          ) },
        ]}
      />
    </KidPage>
  );
}
