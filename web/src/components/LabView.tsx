"use client";

// 연구소 화면: 큰 질문 → 지금 값 계기판 → 오늘 이야기(나이별) → 탐구 미션 → 이 연구소와 이어지는 직업.
import Link from "next/link";
import DemoBanner from "@/components/DemoBanner";
import EyeLevelPanel from "@/components/EyeLevelPanel";
import MissionCard from "@/components/MissionCard";
import type { Lab } from "@/data/missions";
import { useNow } from "@/hooks/useNow";
import { LAB_ORDER, LABS, labCareers, labMissions } from "@/lib/labs";
import { liveAnswer } from "@/lib/missions";
import { sunAltitudeAt } from "@/lib/sun";

export default function LabView({ lab }: { lab: Lab }) {
  const info = LABS[lab];
  const now = useNow();
  const data = now.status === "ready" ? now.data : null;
  const sun = data ? sunAltitudeAt(data.updated_at) : null;
  const gauges = info.gauges(data, sun);

  return (
    <main className="mx-auto grid max-w-6xl gap-5 px-4 py-5">
      <nav aria-label="다른 연구소" className="flex flex-wrap gap-1.5 text-sm">
        <Link href="/labs" className="text-muted underline-offset-2 hover:underline">
          연구소
        </Link>
        <span className="text-muted">/</span>
        {LAB_ORDER.map((id) => (
          <Link
            key={id}
            href={`/labs/${id}`}
            aria-current={id === lab ? "page" : undefined}
            className={`rounded-pill px-2.5 py-0.5 ${id === lab ? "bg-ink text-white" : "border border-line bg-surface"}`}
          >
            {LABS[id].emoji} {LABS[id].title.replace(" 연구소", "")}
          </Link>
        ))}
      </nav>

      <header className="grid gap-2 rounded-card p-5 text-white" style={{ background: `linear-gradient(135deg, ${info.color}, var(--color-basalt))` }}>
        <p className="text-xs opacity-80">{info.engine}</p>
        <h1 className="text-3xl font-bold">
          <span aria-hidden="true">{info.emoji}</span> {info.title}
        </h1>
        <p className="opacity-90">{info.tagline}</p>
        <p className="mt-1 justify-self-start rounded-pill bg-white/15 px-3 py-1 text-sm">오늘의 큰 질문 · {info.bigQuestion}</p>
      </header>

      <DemoBanner data={data} />

      {(lab === "space" || lab === "energy") && (
        <Link
          href={lab === "space" ? "/play/iss" : "/play/windmill"}
          className="flex items-center justify-between gap-3 rounded-card border border-line bg-surface p-4 hover:shadow-md"
        >
          <span>
            <b>{lab === "space" ? "🛰️ 우주 집 잡기" : "🌬️ 후~ 불어서 풍차 돌리기"}</b>
            <span className="block text-sm text-muted">
              {lab === "space" ? "오늘 밤 우주 집이 제주 하늘을 지나가는 시각을 알아보고 잡아 봐요." : "내 입김 풍차와 오늘 제주 바람 풍차를 비교해요."}
            </span>
          </span>
          <span className="font-bold" style={{ color: info.color }}>놀이 →</span>
        </Link>
      )}

      <section aria-labelledby="gauges-title" className="grid gap-2">
        <h2 id="gauges-title" className="font-bold">지금 값</h2>
        <ul className="grid gap-3 sm:grid-cols-3">
          {gauges.map((g) => (
            <li key={g.label} className="rounded-card border border-line bg-surface p-4">
              <p className="text-sm text-muted">{g.label}</p>
              <p className="font-mono text-2xl font-bold tabular-nums" style={{ color: info.color }}>
                {now.status === "loading" ? "…" : g.value}
              </p>
              {g.hint && <p className="text-xs text-muted">{g.hint}</p>}
            </li>
          ))}
        </ul>
      </section>

      {data && <EyeLevelPanel data={data} sunAltitude={sun} engine={lab} title={`${info.title} · 오늘 이야기`} />}

      <section aria-labelledby="lab-missions" className="grid gap-2">
        <h2 id="lab-missions" className="font-bold">탐구 미션</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {labMissions(lab).map((m) => (
            <MissionCard key={m.id} mission={m} answer={liveAnswer(m.answerFrom, data, sun ?? undefined)} loading={now.status === "loading"} />
          ))}
        </ul>
      </section>

      <section aria-labelledby="careers" className="grid gap-2 rounded-card border border-line bg-surface p-4">
        <h2 id="careers" className="font-bold">이 연구소와 이어지는 일</h2>
        <ul className="flex flex-wrap gap-2">
          {labCareers(lab).map((c) => (
            <li key={c} className="rounded-pill bg-mist px-3 py-1 text-sm">
              {c}
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted">미션 카드에 적힌 직업이에요. 미션 내용은 샘플(버전 0)이에요.</p>
      </section>
    </main>
  );
}
