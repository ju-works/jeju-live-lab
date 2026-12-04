"use client";

// 물방울 여행(제주 지하수): 예측 → 사다리 따라 내려가며 관찰 → 놀람 → "스며들기" 이름 붙이기. 값은 지금 비 · 습도만.
import { Droplets } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { KidCard, KidPage, KidTabs, PageHead } from "@/components/kid/KidUI";
import { useNow } from "@/hooks/useNow";
import { PREDICT, waterSteps } from "@/lib/water";

export default function WaterPage() {
  const now = useNow();
  const data = now.status === "ready" ? now.data : null;
  const steps = waterSteps(data);
  const [pick, setPick] = useState<string | null>(null);
  const [at, setAt] = useState(-1); // 물방울이 내려간 칸(-1 = 아직 출발 전)
  const done = at >= steps.length - 1;
  const [tab, setTab] = useState(0);

  return (
    <KidPage>
      <PageHead icon={Droplets} title="물방울 여행" sub="한라산에 내린 비는 어디로 갈까? 제주 땅속 물길을 따라가요." say="나랑 같이 땅속으로 가 볼래?" mood="think" />

      <KidTabs
        label="물방울 여행 단계"
        value={tab}
        onChange={setTab}
        tabs={[
          {
            id: "predict",
            emoji: "🤔",
            label: "예측",
            panel: (
              <>
      <KidCard className="grid gap-2">
        <b className="text-lg">🤔 {PREDICT.q}</b>
        <div className="grid gap-2 sm:grid-cols-3">
          {PREDICT.options.map((o) => (
            <button key={o.key} type="button" onClick={() => setPick(o.key)} aria-pressed={pick === o.key} className={`squishy rounded-2xl border-2 px-3 py-3 font-bold ${pick === o.key ? "border-[#1f8aa6] bg-[#e6f5fa]" : "border-transparent bg-[#f4f8fb]"}`}>
              {o.text}
            </button>
          ))}
        </div>
        {pick && (
          <>
            <p className="text-sm text-muted">좋아! 이제 물방울을 따라 내려가며 확인해 봐요.</p>
            <button type="button" onClick={() => setTab(1)} className="w-fit rounded-full bg-[#1f8aa6] px-5 py-2 font-bold text-white">
              💧 여행 떠나기 →
            </button>
          </>
        )}
      </KidCard>

              </>
            ),
          },
          {
            id: "trip",
            emoji: "💧",
            label: "여행",
            panel: (
              <>
      <KidCard className="grid gap-3">
        <ol className="relative grid gap-3 border-l-4 border-dashed border-[#9fd3e3] pl-6" aria-label="한라산에서 바다까지 물길">
          {steps.map((s, i) => (
            <li key={s.id} className={`relative grid gap-1 rounded-2xl p-3 transition ${i <= at ? "bg-[#e6f5fa]" : "bg-[#f7f9fa] opacity-70"}`}>
              <span className="absolute -left-[2.35rem] top-3 grid h-8 w-8 place-items-center rounded-full bg-white text-lg shadow-sm" aria-hidden="true">
                {i === at ? "💧" : s.emoji}
              </span>
              <b>
                {s.name} <span className="text-xs font-normal text-muted">{s.height}</span>
              </b>
              {i <= at && <span className="rise-in text-sm">{s.text}</span>}
              {i <= at && s.live && <span className="rise-in text-xs text-[#1f8aa6]">{s.live}</span>}
            </li>
          ))}
        </ol>
        {!done ? (
          <button type="button" onClick={() => setAt((v) => v + 1)} className="w-fit rounded-full bg-[#1f8aa6] px-5 py-2 font-bold text-white">
            {at < 0 ? "💧 물방울 출발!" : "아래로 내려가기 ↓"}
          </button>
        ) : (
          <div className="rise-in grid gap-1 rounded-2xl bg-[#fff4e2] p-3" role="status">
            <p className="text-lg font-bold">
              {pick === PREDICT.answer ? "🎯 예측이 맞았어!" : pick ? "😮 생각과 달랐지?" : "😮 놀랍지?"} 제주 비는 땅속으로 <b>{PREDICT.name}</b>!
            </p>
            <p className="text-sm">이름 붙이기: 물이 땅속으로 쏙 들어가는 것 = <b>스며들기</b>. 제주 땅은 구멍이 많은 화산 돌이라 잘 스며들어요.</p>
            <p className="text-xs text-muted">해 보기(선생님 · 가족과): 송이 · 모래 · 흙에 같은 양의 물을 부으면 어디가 가장 빨리 빠질까?</p>
            <Link href="/jeju/spring-water" className="w-fit font-bold text-[#1f8aa6] underline">
              💧 자연 도감 &quot;땅에서 솟는 물(용천수)&quot; 읽으러 가기 →
            </Link>
          </div>
        )}
      <p className="text-xs text-muted">
        미래 연결 · 지하수를 아끼고 깨끗하게 지키는 일은 물 과학자 · 환경 연구원이 해요. 값은 지금 비 · 습도만 써요(땅속 물 높이는 실시간 공식 자료가 없어서 안 보여요).
      </p>
      </KidCard>
              </>
            ),
          },
        ]}
      />
    </KidPage>
  );
}
