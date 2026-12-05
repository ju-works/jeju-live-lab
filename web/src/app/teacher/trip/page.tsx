"use client";

// 체험 날 카드(선생님 큰 화면): ① 체험 전 모둠 예측 카드 → ② 다녀와서 놀람 카드(그 순간 실시간 값 함께) → ③ 모둠 발표 화면 자동 정리.
// 안내만: 장소 · 코스 · 예약 없음. 정해진 카드만(자유 글 · 사진 없음). 이 기기에만 저장, 모둠은 번호만.
import { Bus } from "lucide-react";
import { useEffect, useState } from "react";
import { InlineIcon, WhereBar } from "@/components/kid/KidUI";
import ArtCard from "@/components/ArtCard";
import { useNow } from "@/hooks/useNow";
import { liveFact, loadTrip, newTrip, predictHit, saveTrip, SURPRISES, THEMES, type ThemeKey, type Trip } from "@/lib/trip";

const STEPS = ["① 예측 카드 (체험 전)", "② 놀람 카드 (다녀와서)", "③ 모둠 발표"] as const;

export default function TripPage() {
  const now = useNow();
  const live = now.status === "ready" ? now.data : null;
  const [trip, setTrip] = useState<Trip | null>(null);
  const [step, setStep] = useState(0);
  const [theme, setTheme] = useState<ThemeKey>("wind");
  const [groups, setGroups] = useState(4);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTrip(loadTrip());
  }, []);
  const update = (t: Trip | null) => {
    setTrip(t);
    saveTrip(t);
  };
  const th = THEMES.find((t) => t.key === (trip?.theme ?? theme))!;
  const setCard = (g: number, patch: Partial<Trip["groups"][number]>) => trip && update({ ...trip, groups: trip.groups.map((x) => (x.group === g ? { ...x, ...patch } : x)) });

  return (
    <main className="mx-auto grid max-w-6xl gap-4 px-4 py-5">
      <WhereBar trail={[{ label: "선생님", href: "/teacher" }, { label: "체험 날 카드" }]} />
      <header>
        <h1 className="text-2xl font-bold"><InlineIcon icon={Bus} size={24} />체험 날 카드 · 예측 → 놀람 → 모둠 발표</h1>
        <p className="text-sm text-muted">장소 · 코스는 안내하지 않아요. 정해진 카드만 쓰고, 모둠은 번호로만 적어요. 이 기기에만 저장돼요.</p>
      </header>
      <ArtCard slot="trip-weather" className="h-28 w-full rounded-2xl sm:h-36" />

      <section className="grid gap-2 rounded-card border border-line bg-surface p-4 sm:grid-cols-3" aria-label="체험학습 안내">
        <div className="grid content-start gap-1 rounded-2xl bg-[#fffaf2] p-3 text-xs leading-relaxed">
          <b className="text-sm text-[#e8621a]">🎒 준비물</b>
          <p className="text-muted">마실 물, 모자·겉옷(바람 대비), 미끄럽지 않은 운동화, 모둠별 필기도구(또는 태블릿 1대).</p>
        </div>
        <div className="grid content-start gap-1 rounded-2xl bg-[#fffaf2] p-3 text-xs leading-relaxed">
          <b className="text-sm text-[#2f3a8f]">🧭 활동 순서</b>
          <p className="text-muted">① 출발 전 모둠별 예측 고르기 → ② 현장에서 오감으로 관찰하기 → ③ 돌아와서 실제 관측값과 비교해 발표하기.</p>
        </div>
        <div className="grid content-start gap-1 rounded-2xl bg-[#fffaf2] p-3 text-xs leading-relaxed">
          <b className="text-sm text-[#2f9a57]">🛟 안전 수칙</b>
          <p className="text-muted">당일 야외 활동 여부는 선생님·보호자가 기상특보와 현장 상황을 보고 판단해요. 돌담·바닷가에서는 뛰지 않고 짝과 함께 움직여요.</p>
        </div>
      </section>

      {!trip ? (
        <section className="grid gap-3 rounded-card border border-line bg-surface p-4">
          <b>체험 주제 고르기</b>
          <div className="flex flex-wrap gap-2">
            {THEMES.map((t) => (
              <button key={t.key} type="button" onClick={() => setTheme(t.key)} aria-pressed={theme === t.key} className={`rounded-2xl border-2 px-4 py-2 font-bold ${theme === t.key ? "border-[#2f3a8f] bg-[#eef0fb]" : "border-transparent bg-[#f7f9fa]"}`}>
                {t.emoji} {t.name}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm">모둠 수</span>
            {[2, 3, 4, 5, 6].map((n) => (
              <button key={n} type="button" onClick={() => setGroups(n)} aria-pressed={groups === n} className={`rounded-full px-3 py-1 text-sm font-bold ${groups === n ? "bg-[#5a2a10] text-white" : "bg-[#f1e6d8]"}`}>
                {n}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => update(newTrip(theme, groups))} className="w-fit rounded-full bg-[#2f3a8f] px-5 py-2 font-bold text-white">
            카드 시작하기
          </button>
        </section>
      ) : (
        <>
          <nav className="flex flex-wrap items-center gap-2" aria-label="단계">
            {STEPS.map((s, i) => (
              <button key={s} type="button" onClick={() => setStep(i)} aria-current={step === i ? "step" : undefined} className={`rounded-full px-4 py-2 font-bold ${step === i ? "bg-[#2f3a8f] text-white" : "bg-[#eef0fb]"}`}>
                {s}
              </button>
            ))}
            <span className="ml-auto text-sm text-muted">
              {th.emoji} {th.name}
            </span>
            <button type="button" onClick={() => confirm("체험 카드를 모두 지우고 새로 시작할까요?") && update(null)} className="text-xs text-muted underline">
              새로 시작
            </button>
          </nav>

          {step < 2 && (
            <p className="text-xl font-bold">{step === 0 ? `🤔 ${th.question}` : "😮 다녀와서 가장 놀란 건 뭐였어?"}</p>
          )}
          {step === 1 && <p className="text-sm text-muted">카드를 고르는 순간의 실시간 값이 함께 저장돼요: {liveFact(th.key, live) ?? "지금 값 없음 —"}</p>}

          {step < 2 ? (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {trip.groups.map((g) => (
                <li key={g.group} className="grid gap-2 rounded-card border border-line bg-surface p-3">
                  <b>{g.group}모둠</b>
                  <div className="flex flex-wrap gap-2">
                    {(step === 0 ? th.predicts : SURPRISES).map((c) => {
                      const on = (step === 0 ? g.predict : g.surprise) === c.key;
                      return (
                        <button
                          key={c.key}
                          type="button"
                          aria-pressed={on}
                          onClick={() => (step === 0 ? setCard(g.group, { predict: c.key }) : setCard(g.group, { surprise: c.key, fact: liveFact(th.key, live), hit: g.predict ? predictHit(th.key, g.predict, live) : null }))}
                          className={`squishy rounded-2xl border-2 px-3 py-2 text-sm font-bold ${on ? "border-[#ff8a3d] bg-[#fff4e2]" : "border-transparent bg-[#f7f9fa]"}`}
                        >
                          {c.emoji} {c.text}
                        </button>
                      );
                    })}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <section className="grid gap-3" aria-label="모둠 발표">
              {trip.groups.map((g) => {
                const p = th.predicts.find((c) => c.key === g.predict);
                const s = SURPRISES.find((c) => c.key === g.surprise);
                return (
                  <article key={g.group} className="rise-in grid gap-2 rounded-card border border-line bg-surface p-4 sm:grid-cols-[6rem_1fr_1fr_1fr] sm:items-center" style={{ ["--d" as string]: `${g.group * 80}ms` }}>
                    <b className="text-2xl">{g.group}모둠</b>
                    <p><span className="block text-xs text-muted">우리 예측</span><b className="text-lg">{p ? `${p.emoji} ${p.text}` : "—"}</b></p>
                    <p>
                      <span className="block text-xs text-muted">그때 실제 값</span>
                      <b>{g.fact ?? "—"}</b>
                      {g.hit === true && <span className="ml-1 text-[#2f9a57]">🎯 맞았어!</span>}
                      {g.hit === false && <span className="ml-1 text-[#e0661a]">달랐어!</span>}
                    </p>
                    <p><span className="block text-xs text-muted">가장 놀란 것</span><b className="text-lg">{s ? `${s.emoji} ${s.text}` : "—"}</b></p>
                  </article>
                );
              })}
              <p className="text-xs text-muted">발표 순서: 우리 예측 → 그때 실제 값 → 가장 놀란 것 → “다음엔 무엇을 알아볼까?” 한 문장. 사진 없이 카드로만.</p>
            </section>
          )}
        </>
      )}
    </main>
  );
}
