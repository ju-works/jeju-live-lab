"use client";

// 📓 나만의 데이터 일기 (핵심 혁신 4, 3~5학년). 매일 한 번: 오늘 값 자동 기입 → 하늘·느낌·한 줄 생각 → 내일 바람 예측.
// 일주일이 모이면 그래프로 보고 규칙을 찾습니다. 기록은 이 기기에만 저장합니다(이름·위치 없음).
import { useEffect, useState } from "react";
import ClassBox from "@/components/ClassBox";
import DemoBanner from "@/components/DemoBanner";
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

const CHARTS = VALUE_META.filter((m) => ["temp", "wind", "hallasan_temp", "moon_age"].includes(m.key));

function Choice<K extends string>({ items, value, onChange, name }: { items: readonly { key: K; label: string; emoji?: string }[]; value: K | null; onChange: (k: K) => void; name: string }) {
  return (
    <div role="radiogroup" aria-label={name} className="flex flex-wrap gap-2">
      {items.map((item) => {
        const on = value === item.key;
        return (
          <button
            key={item.key}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(item.key)}
            className={`rounded-pill border px-3 py-1.5 text-sm ${on ? "border-ink bg-ink text-white" : "border-line bg-surface hover:bg-mist"}`}
          >
            {item.emoji && <span aria-hidden="true">{item.emoji} </span>}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

type Pick = { sky: SkyKey | null; feel: FeelKey | null; note: string; predict_wind: PredictKey | null };

/** 오늘 적을 칸들. 오늘 이미 적었다면 그 내용으로 시작합니다(고쳐 쓰기). */
function TodayForm({ initial, onSave, message }: { initial?: DiaryEntry; onSave: (pick: Pick) => void; message: string }) {
  const [sky, setSky] = useState<SkyKey | null>(initial?.sky ?? null);
  const [feel, setFeel] = useState<FeelKey | null>(initial?.feel ?? null);
  const [note, setNote] = useState(initial?.note ?? "");
  const [predict, setPredict] = useState<PredictKey | null>(initial?.predict_wind ?? null);
  return (
    <>
            <div className="grid gap-1">
              <p className="text-sm font-bold">2. 창밖 하늘은 어때요?</p>
              <Choice name="하늘" items={SKY_CHOICES} value={sky} onChange={setSky} />
            </div>
            <div className="grid gap-1">
              <p className="text-sm font-bold">3. 바깥 공기는 어떤 느낌이에요?</p>
              <Choice name="느낌" items={FEEL_CHOICES} value={feel} onChange={setFeel} />
            </div>
            <label className="grid gap-1">
              <span className="text-sm font-bold">4. 오늘 알게 된 것 한 줄 ({note.length}/{NOTE_MAX})</span>
              <input
                value={note}
                maxLength={NOTE_MAX}
                onChange={(e) => setNote(e.target.value)}
                placeholder="예: 한라산 꼭대기는 영하였어요"
                className="rounded-xl border border-line px-3 py-2"
              />
              <span className="text-xs text-muted">이름이나 사는 곳은 적지 않아요.</span>
            </label>
            <div className="grid gap-1">
              <p className="text-sm font-bold">5. 내일 이맘때 바람은? (내일 일기에서 실제 값으로 채점해요)</p>
              <Choice name="내일 바람 예측" items={PREDICT_CHOICES} value={predict} onChange={setPredict} />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => onSave({ sky, feel, note, predict_wind: predict })} className="rounded-pill bg-ink px-5 py-2 font-bold text-white">
                {initial ? "오늘 일기 고쳐 쓰기" : "오늘 일기 적기"}
              </button>
              {message && <p role="status" className="text-sm">{message}</p>}
            </div>
    </>
  );
}

export default function DiaryPage() {
  const now = useNow();
  const data = now.status === "ready" ? now.data : null;
  const [list, setList] = useState<DiaryEntry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [message, setMessage] = useState("");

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

  const save = (pick: Pick) => {
    if (!data) return;
    const next = upsertEntry(list, makeEntry(data, new Date(), pick));
    setList(next);
    setMessage(saveDiary(next) ? "오늘 일기를 적었어요! 내일 또 만나요." : "이 브라우저에서는 저장할 수 없어요(개인 정보 보호 모드인지 확인해 주세요). 화면을 닫으면 사라져요.");
  };

  const remove = (date: string) => {
    if (!window.confirm(`${shortDate(date)} 일기를 지울까요?`)) return;
    const next = removeEntry(list, date);
    setList(next);
    saveDiary(next);
  };

  return (
    <main className="mx-auto grid max-w-5xl gap-4 px-4 py-5">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">📓 나만의 데이터 일기</h1>
          <p className="text-sm text-muted">하루에 한 번, 비슷한 시각에 오늘의 제주를 적어요. 일주일이 모이면 나만의 규칙을 찾아봐요. (3~5학년)</p>
        </div>
        <button type="button" onClick={() => window.print()} className="rounded-pill border border-line bg-surface px-3 py-1.5 text-sm print:hidden">
          🖨️ 인쇄
        </button>
      </header>
      <DemoBanner data={data} />

      <section aria-labelledby="today-h" className="grid gap-3 rounded-card border border-line bg-surface p-4 print:hidden">
        <h2 id="today-h" className="text-lg font-bold">
          ✏️ 오늘 일기 {today && <span className="text-base font-normal text-muted">· {shortDate(today)}</span>}
        </h2>
        {now.status === "loading" && <p className="text-muted">오늘의 제주를 불러오는 중이에요…</p>}
        {now.status === "error" && <p>오늘 값을 받지 못했어요. 잠시 뒤에 다시 열어 주세요.</p>}
        {values && (
          <>
            <div>
              <p className="mb-1 text-sm font-bold">1. 오늘 제주의 값 (자동으로 적혀요)</p>
              <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {VALUE_META.map((m) => (
                  <div key={m.key} className="rounded-xl bg-mist px-3 py-2">
                    <dt className="text-xs text-muted">{m.label}</dt>
                    <dd className="font-mono text-lg">{num(values[m.key], ` ${m.unit}`, m.digits)}</dd>
                  </div>
                ))}
              </dl>
              {data && <p className="mt-1 text-xs text-muted">출처: 기상청 · 국립해양조사원 · 한국천문연구원 (서버가 모은 시각 {data.updated_at.slice(0, 16).replace("T", " ")}). — 는 받지 못한 값이에요.</p>}
            </div>
            {loaded && <TodayForm key={todays?.date ?? "new"} initial={todays} onSave={save} message={message} />}
            {data?.demo && <p className="text-xs text-muted">데모 데이터는 {data.demo.recorded} 날짜로 적혀요. 지금 제주의 값이 아니라서 오늘 날짜로 적지 않아요.</p>}
          </>
        )}
      </section>

      <ClassBox today={todays} />

      <section aria-labelledby="week-h" className="grid gap-3">
        <h2 id="week-h" className="text-lg font-bold">📊 일주일 그래프</h2>
        {loaded && list.length === 0 ? (
          <p className="rounded-card border border-dashed border-line bg-surface p-4 text-muted">아직 일기가 없어요. 오늘부터 적으면 매일 막대가 하나씩 생겨요.</p>
        ) : (
          endDate && (
            <div className="grid gap-3 sm:grid-cols-2">
              {CHARTS.map((m) => (
                <WeekChart key={m.key} title={m.label} unit={m.unit} color={m.color} digits={m.digits} points={weekSeries(list, m.key, endDate)} />
              ))}
            </div>
          )
        )}
      </section>

      {checks.length > 0 && (
        <section aria-labelledby="check-h" className="grid gap-2 rounded-card border border-line bg-surface p-4">
          <h2 id="check-h" className="text-lg font-bold">🎯 자연이 채점한 내 바람 예측</h2>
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
        </section>
      )}

      <section aria-labelledby="clue-h" className="grid gap-2 rounded-card border border-line bg-surface p-4">
        <h2 id="clue-h" className="text-lg font-bold">🔍 규칙 찾기</h2>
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
          💡 <b>내가 찾은 규칙:</b> ______________________________________
        </p>
        <p className="text-sm text-muted">🔭 미래 연결: 날마다 같은 시각에 재고 기록하는 일은 기상 연구원과 에너지 연구원이 가장 먼저 하는 일이에요. 기록이 쌓여야 내일을 예측할 수 있거든요.</p>
      </section>

      {list.length > 0 && (
        <section aria-labelledby="list-h" className="grid gap-2">
          <h2 id="list-h" className="text-lg font-bold">🗂️ 내 일기 ({list.length}일)</h2>
          <ul className="grid gap-2">
            {[...list].reverse().map((e) => {
              const s = SKY_CHOICES.find((x) => x.key === e.sky);
              const f = FEEL_CHOICES.find((x) => x.key === e.feel);
              return (
                <li key={e.date} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-card border border-line bg-surface px-3 py-2 text-sm">
                  <b>{shortDate(e.date)}</b>
                  {e.demo && <span className="rounded-pill bg-energy/10 px-2 text-xs">데모</span>}
                  <span>{s ? `${s.emoji} ${s.label}` : "하늘 —"}</span>
                  <span>{f ? `${f.emoji} ${f.label}` : ""}</span>
                  <span className="font-mono">{num(e.values.temp, "℃")} · {num(e.values.wind, " m/s")}</span>
                  {e.note && <span className="min-w-0 flex-1">“{e.note}”</span>}
                  <button type="button" onClick={() => remove(e.date)} className="ml-auto text-xs text-muted underline print:hidden">
                    지우기
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="text-xs text-muted print:hidden">일기는 이 기기(브라우저)에만 저장돼요. 다른 기기에서는 보이지 않아요.</p>
        </section>
      )}
    </main>
  );
}
