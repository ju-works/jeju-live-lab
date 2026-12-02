"use client";

// 연구소 고르기: 연구소마다 큰 카드 한 장과 지금 값 하나. (NASA Space Place 처럼 주제별 큰 입구)
import Link from "next/link";
import DemoBanner from "@/components/DemoBanner";
import { useNow } from "@/hooks/useNow";
import { LAB_ORDER, LABS, labMissions } from "@/lib/labs";
import { sunAltitudeAt } from "@/lib/sun";

export default function LabsPage() {
  const now = useNow();
  const data = now.status === "ready" ? now.data : null;
  const sun = data ? sunAltitudeAt(data.updated_at) : null;

  return (
    <main className="mx-auto grid max-w-6xl gap-4 px-4 py-5">
      <header>
        <h1 className="text-2xl font-bold">제주 연구소</h1>
        <p className="text-sm text-muted">제주의 미래를 만드는 세 가지 성장엔진(에너지 · 우주 · 바이오)과 바다·한라산 과학. 어디부터 탐구할까요?</p>
      </header>
      <DemoBanner data={data} />
      <ul className="grid gap-4 sm:grid-cols-2">
        {LAB_ORDER.map((id) => {
          const lab = LABS[id];
          const first = lab.gauges(data, sun)[0];
          return (
            <li key={id}>
              <Link
                href={`/labs/${id}`}
                className="grid h-full gap-3 rounded-card border border-line bg-surface p-5 transition hover:-translate-y-0.5 hover:shadow-md"
                style={{ borderTop: `6px solid ${lab.color}` }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-muted">{lab.engine}</p>
                    <h2 className="text-xl font-bold">
                      <span aria-hidden="true">{lab.emoji}</span> {lab.title}
                    </h2>
                  </div>
                  <span className="rounded-pill border border-line px-2.5 py-0.5 text-xs text-muted">미션 {labMissions(id).length}개</span>
                </div>
                <p>{lab.tagline}</p>
                <div className="rounded-xl bg-mist p-3">
                  <p className="text-xs text-muted">지금 · {first.label}</p>
                  <p className="font-mono text-2xl font-bold tabular-nums" style={{ color: lab.color }}>
                    {now.status === "loading" ? "…" : first.value}
                  </p>
                  {first.hint && <p className="text-xs text-muted">{first.hint}</p>}
                </div>
                <p className="text-sm font-bold" style={{ color: lab.color }}>
                  연구소 들어가기 →
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
