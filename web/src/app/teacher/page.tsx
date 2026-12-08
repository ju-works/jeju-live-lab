"use client";

// 선생님 화면: 학년과 미션을 고르면, 오늘의 실제 데이터가 채워진 학습지를 바로 인쇄합니다(AI 없이 템플릿).
// 학습지 순서: 관찰(오늘 값 자동) → 예측 → 확인 → 내 생각 → 미래 연결 질문.
import { Compass, GraduationCap, MonitorPlay, Printer } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import DemoBanner from "@/components/DemoBanner";
import { InlineIcon, KidCard, KidPage, KidTabs, PageHead, Pill } from "@/components/kid/KidUI";
import TeacherToday from "@/components/TeacherToday";
import TopicCardCatalog from "@/components/TopicCardCatalog";
import { CHAPTERS } from "@/data/jeju";
import { MISSIONS, type Age } from "@/data/missions";
import { BAND_LABEL, BANDS, bandOf, contentBandForSelection, highAge, type Band } from "@/lib/ageBand";
import { useNow } from "@/hooks/useNow";
import { sunAltitudeAt } from "@/lib/sun";
import { buildChapterWorksheet, buildWorksheet, outdoorNote } from "@/lib/worksheet";

const TEACHER_CATALOG = [
  { slot: "catalog-teacher-observe", title: "오늘 제주 관찰", description: "실시간 환경 값을 함께 보고 아이들의 첫 질문을 열어요.", ratio: "card" },
  { slot: "catalog-teacher-predict", title: "예측하고 확인하기", description: "정답을 먼저 가르치지 않고 예측·관찰·놀람 순서로 진행해요.", ratio: "card" },
  { slot: "catalog-teacher-outdoor", title: "바깥 관찰 도움말", description: "곶자왈·바닷가·한라산 주변에서 안전하게 살펴볼 점을 준비해요.", ratio: "card" },
  { slot: "catalog-teacher-family", title: "가정과 이어가기", description: "수업 뒤 보호자와 오늘의 제주 이야기를 가볍게 이어가요.", ratio: "card" },
] as const;


function Lines({ n = 2 }: { n?: number }) {
  return (
    <div aria-hidden="true" className="grid gap-5 pt-3">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="border-b border-dashed border-line" />
      ))}
    </div>
  );
}

export default function TeacherPage() {
  const now = useNow();
  const data = now.status === "ready" ? now.data : null;
  // 연령은 유아 · 저학년 · 고학년. 고학년은 기본 3~4학년 수준, '한 걸음 더'를 켜면 5학년 수준 학습지.
  const [band, setBand] = useState<Band>("g34");
  const [deeper, setDeeper] = useState(false);
  const choices = useMemo(() => MISSIONS.filter((m) => contentBandForSelection(band) === "all" || m.ages.some((a) => bandOf(a) === contentBandForSelection(band))), [band]);
  const [missionId, setMissionId] = useState<string>(choices[0]?.id ?? MISSIONS[0].id);
  const [withKey, setWithKey] = useState(true);
  const [kind, setKind] = useState<"mission" | "chapter">("mission");
  const [chapterId, setChapterId] = useState(CHAPTERS[0].id);
  const mission = choices.find((m) => m.id === missionId) ?? choices[0];
  const sun = data ? sunAltitudeAt(data.updated_at) : null;
  const chapter = CHAPTERS.find((c) => c.id === chapterId) ?? CHAPTERS[0];
  const age: Age = band === "k" ? "유치원" : (band === "all" || band === "g12") ? "1~2학년" : highAge(kind === "chapter" || !mission ? ["3~4학년", "5학년"] : mission.ages, deeper);
  const ws = kind === "chapter" ? buildChapterWorksheet(chapter, age, data, sun) : mission ? buildWorksheet(mission, age, data, sun) : null;
  const note = outdoorNote(data);
  const warnings = data?.jeju_warnings?.filter((item) => item.place && item.kind).sort((a, b) => Number(a.place.includes("바다")) - Number(b.place.includes("바다")));
  const kinder = band === "k";

  return (
    <KidPage me={false}>
      <PageHead icon={GraduationCap} title="선생님 화면" sub="오늘의 실제 제주 데이터가 채워진 학습지를 만들어 인쇄하거나 큰 화면으로 수업해요. 아이 개인정보는 받지 않아요." say="선생님, 오늘 제주로 수업 준비해 볼까요?" />
      <DemoBanner data={data} />
      {note && (
        <p className="rounded-[20px] bg-white/95 px-4 py-2 text-sm shadow-sm print:hidden">
          <b>오늘 바깥 관찰 참고</b> · {note} <span className="text-muted">(판단은 선생님이 해 주세요)</span>
        </p>
      )}
      {warnings && warnings.length > 0 && (
        <p className="rounded-[20px] bg-white/95 px-4 py-2 text-sm shadow-sm print:hidden">
          <b>제주 기상특보 발표</b> · {warnings.slice(0, 2).map((item) => `${item.place} ${item.kind} ${item.level}`).join(" · ")}
          {warnings.length > 2 ? ` 외 ${warnings.length - 2}건` : ""} <span className="text-muted">(예비특보 포함 · 기상청 API허브, 판단은 선생님이 해 주세요)</span>
        </p>
      )}

      <KidTabs
        label="선생님 화면 나누기"
        tabs={[
          { id: "prep", emoji: "🧭", label: "수업 준비", panel: (
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px] print:block">
      <KidCard className="grid gap-4 print:hidden" aria-label="수업 준비 3단계">
        <h2 className="text-lg font-extrabold"><InlineIcon icon={Compass} />수업 준비 3단계</h2>
        <div className="grid gap-2">
          <p className="text-sm font-bold">
            <span className="mr-1 rounded-full bg-[#ff8a3d] px-2 text-white">1</span> 연령 고르기
          </p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="연령">
            {BANDS.map((b) => (
              <Pill
                key={b.id}
                on={band === b.id}
                onClick={() => {
                  setBand(b.id);
                  setMissionId(MISSIONS.find((m) => m.ages.some((a) => bandOf(a) === contentBandForSelection(b.id)))?.id ?? MISSIONS[0].id);
                }}
              >
                {b.label} <span className="text-xs font-normal opacity-80">{b.sub}</span>
              </Pill>
            ))}
            {(band === "g34" || band === "g56") && (
              <label className="flex min-h-11 items-center gap-2 rounded-full bg-[#f7f2ea] px-4 text-sm font-bold">
                <input type="checkbox" checked={deeper} onChange={(e) => setDeeper(e.target.checked)} className="h-4 w-4 accent-[#ff8a3d]" />
                한 걸음 더(5학년)
              </label>
            )}
          </div>
        </div>
        <div className="grid gap-2">
          <p className="text-sm font-bold">
            <span className="mr-1 rounded-full bg-[#ff8a3d] px-2 text-white">2</span> 활동 고르기
          </p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="학습지 종류">
          {(
            [
              ["mission", "오늘의 도전"],
              ["chapter", "제주 자연 도감"],
            ] as const
          ).map(([k, label]) => (
            <Pill key={k} on={kind === k} onClick={() => setKind(k)} color="#5a2a10">
              {label}
            </Pill>
          ))}
        </div>
        {kind === "chapter" ? (
          <label className="grid min-w-0 gap-1 text-sm">
            제주 자연 도감
            <select value={chapter.id} onChange={(e) => setChapterId(e.target.value)} className="w-full min-w-0 rounded-lg border border-line bg-surface px-2.5 py-2">
              {CHAPTERS.map((c) => (
                <option key={c.id} value={c.id}>
                  제{c.no}장 {c.title} · {c.activity.minutes}분
                </option>
              ))}
            </select>
          </label>
        ) : (
        <label className="grid min-w-0 gap-1 text-sm">
          도전
          <select value={mission?.id} onChange={(e) => setMissionId(e.target.value)} className="w-full min-w-0 rounded-lg border border-line bg-surface px-2.5 py-2">
            {choices.map((m) => (
              <option key={m.id} value={m.id}>
                [{m.kind}] {m.title} · {m.minutes}분
              </option>
            ))}
          </select>
        </label>
        )}
        </div>
        <div className="grid gap-2">
          <p className="text-sm font-bold">
            <span className="mr-1 rounded-full bg-[#ff8a3d] px-2 text-white">3</span> 인쇄 또는 큰 화면
          </p>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => window.print()} className="rounded-full bg-[#ff8a3d] px-4 py-2 text-sm font-bold text-white">
            <InlineIcon icon={Printer} color="currentColor" />학습지 인쇄하기
          </button>
          <Link
            href={kind === "chapter" ? `/lesson/jeju/${chapter.id}` : `/lesson/mission/${mission?.id ?? MISSIONS[0].id}`}
            className="rounded-full bg-[#2f3a8f] px-4 py-2 text-sm font-bold text-white"
          >
            <InlineIcon icon={MonitorPlay} color="currentColor" />큰 화면으로 수업하기
          </Link>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={withKey} onChange={(e) => setWithKey(e.target.checked)} />
            선생님용 정답 쪽 함께 인쇄
          </label>
        </div>
        </div>
      </KidCard>
      <div className="print:hidden">
        <TeacherToday />
      </div>
      </div>

          ) },
          { id: "sheet", emoji: "📄", label: "학습지", panel: (
      ws && (
        <article className="grid gap-4 rounded-card border border-line bg-surface p-6 print:rounded-none print:border-0 print:p-0" aria-label="학습지 미리 보기">
          <header className="grid gap-1 border-b-2 border-ink pb-3">
            <p className="font-mono text-xs tracking-widest text-muted">JEJU LIVE LAB · 오늘의 제주 학습지 · {BAND_LABEL[band]}{(band === "g34" || band === "g56") && age === "5학년" ? " · 한 걸음 더" : ""}</p>
            <h2 className="text-2xl font-bold">{ws.title}</h2>
            <div className="flex flex-wrap gap-6 text-sm">
              <span>날짜: ______________</span>
              <span>이름(별명): ______________</span>
            </div>
          </header>

          {ws.reading.length > 0 && (
            <section className="grid gap-1">
              <h3 className="font-bold">오늘의 제주 읽기</h3>
              {ws.reading.map((t) => (
                <p key={t} className={kinder ? "text-lg" : ""}>
                  {t}
                </p>
              ))}
            </section>
          )}

          <section className="grid gap-2">
            <h3 className="font-bold">1. 관찰 · 오늘 제주의 값</h3>
            <table className="w-full border-collapse text-sm">
              <tbody>
                {ws.observation.map((r) => (
                  <tr key={r.label} className="border-b border-line">
                    <th scope="row" className="py-1.5 pr-3 text-left font-normal text-muted">{r.label}</th>
                    <td className="py-1.5 font-mono tabular-nums">{r.value}</td>
                    <td className="py-1.5 text-right text-xs text-muted">{r.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="text-xs text-muted">
              {ws.dataTime && `데이터 시각 ${ws.dataTime}. `}
              {ws.demo && "데모 데이터(과거에 실제로 받은 값)예요. "}빈칸(______)은 직접 관찰해서 적어요.
            </p>
          </section>

          <section>
            <h3 className="font-bold">2. 예측 · {ws.question}</h3>
            <p className="text-sm text-muted">내 생각: 맞다 ○ / 모르겠다 △ / 아니다 ✕ 에 표시하고 까닭을 적어요.</p>
            <Lines n={kinder ? 1 : 2} />
          </section>

          <section>
            <h3 className="font-bold">3. 확인 · 실제 데이터는?</h3>
            <p className="text-sm text-muted">{ws.howToCheck}</p>
            <Lines n={1} />
          </section>

          {!kinder && (
            <section>
              <h3 className="font-bold">4. 내 생각 · 예측과 같았나요? 왜 그랬을까요?</h3>
              <Lines n={2} />
            </section>
          )}

          <section>
            <h3 className="font-bold">{kinder ? "4" : "5"}. 미래 연결 · {ws.futureQuestion}</h3>
            <Lines n={kinder ? 1 : 2} />
          </section>

          <footer className="text-xs text-muted">데이터: 기상청 · 국립해양조사원 · 한국천문연구원 · Where the ISS at (공공데이터포털) · 미션 내용은 샘플(버전 0)</footer>
        </article>
      )
          ) },
          ...(ws && withKey ? [{ id: "key", emoji: "🔑", label: "정답", panel: (
      ws && (
        <article className="grid gap-2 rounded-card border border-dashed border-line bg-surface p-6 print:break-before-page print:border-0 print:p-0" aria-label="선생님용 정답">
          <h2 className="text-lg font-bold">선생님용 · {ws.title}</h2>
          <p>
            <span className="text-muted">오늘의 정답(실제 데이터):</span> <b>{ws.answerKey ?? "데이터로 확인할 수 없는 미션이에요 — 관찰 결과로 이야기 나눠요"}</b>
          </p>
          <p>
            <span className="text-muted">이름 붙이기(이론):</span> <b>{ws.theory}</b>
          </p>
          <p className="text-sm text-muted">진행 순서: 이론을 먼저 알려 주지 않고, 예측 → 관찰 → 놀람 → 이름 붙이기 순서로 해요.</p>
        </article>
      )
          ) }] : []),
        ]}
      />

      <TopicCardCatalog title="교사·보호자 그림카드" items={TEACHER_CATALOG} />
    </KidPage>
  );
}
