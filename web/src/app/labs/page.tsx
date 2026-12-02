"use client";

// 연구소 고르기 — 연구소마다 색깔 있는 큰 카드: 지금 값 · 내가 해 본 미션 수 · 미래 연결 한 줄.
import { FlaskConical, Telescope } from "lucide-react";
import Link from "next/link";
import DemoBanner from "@/components/DemoBanner";
import { InlineIcon, KidPage, PageHead } from "@/components/kid/KidUI";
import { useNow } from "@/hooks/useNow";
import { useProgress } from "@/hooks/useProgress";
import { LAB_ORDER, LABS, labCareers, labMissions } from "@/lib/labs";
import { sunAltitudeAt } from "@/lib/sun";

export default function LabsPage() {
  const now = useNow();
  const data = now.status === "ready" ? now.data : null;
  const sun = data ? sunAltitudeAt(data.updated_at) : null;
  const p = useProgress();

  return (
    <KidPage>
      <PageHead icon={FlaskConical} title="미래 연구소" sub="제주의 미래를 만드는 세 가지 성장엔진(에너지 · 우주 · 바이오)과 바다·한라산 과학. 어디부터 탐구할까요?" say="오늘은 어느 연구소의 연구원이 되어 볼까?" />
      <DemoBanner data={data} />
      <ul className="grid gap-4 sm:grid-cols-2">
        {LAB_ORDER.map((id) => {
          const lab = LABS[id];
          const first = lab.gauges(data, sun)[0];
          const ms = labMissions(id);
          const done = ms.filter((m) => p.mission[m.id]).length;
          return (
            <li key={id}>
              <Link href={`/labs/${id}`} className="grid h-full overflow-hidden rounded-[28px] bg-white shadow-[0_8px_30px_rgba(28,35,39,0.08)] transition hover:-translate-y-1">
                <span className="grid gap-1 p-5 text-white" style={{ background: `linear-gradient(135deg, ${lab.color}, #2a2f33)` }}>
                  <span className="text-xs opacity-80">{lab.engine}</span>
                  <b className="text-2xl">
                    <span aria-hidden="true">{lab.emoji}</span> {lab.title}
                  </b>
                  <span className="text-sm opacity-90">{lab.tagline}</span>
                </span>
                <span className="grid gap-3 p-5">
                  <span className="grid grid-cols-2 gap-2">
                    <span className="grid rounded-2xl bg-[#f2f7f9] p-3">
                      <span className="text-xs text-muted">지금 · {first.label}</span>
                      <b className="font-mono text-xl tabular-nums" style={{ color: lab.color }}>
                        {now.status === "loading" ? "…" : first.value}
                      </b>
                    </span>
                    <span className="grid content-start gap-1.5 rounded-2xl bg-[#fff4e2] p-3">
                      <span className="text-xs text-muted">내가 해 본 미션</span>
                      <b className="text-xl">
                        {done} <span className="text-sm font-normal text-muted">/ {ms.length}</span>
                      </b>
                      <span className="h-2 overflow-hidden rounded-full bg-white" aria-hidden="true">
                        <span className="block h-full rounded-full bg-[#ff8a3d]" style={{ width: `${ms.length ? (done / ms.length) * 100 : 0}%` }} />
                      </span>
                    </span>
                  </span>
                  <span className="text-sm">
                    <InlineIcon icon={Telescope} size={16} />이어지는 일 · <span className="text-muted">{labCareers(id).slice(0, 3).join(", ")}</span>
                  </span>
                  <span className="w-fit rounded-full px-4 py-1.5 text-sm font-bold text-white" style={{ background: lab.color }}>
                    연구소 들어가기 →
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </KidPage>
  );
}
