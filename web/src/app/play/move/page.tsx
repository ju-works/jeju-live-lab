"use client";

// 몸 놀이 큰 화면(유아 · 저학년): 지금 바람 · 물때 · 우주 집에 따라 몸으로 따라 해요. 선생님이 큰 화면에 띄우고 함께.
import { PersonStanding } from "lucide-react";
import { useState } from "react";
import { KidCard, KidPage, PageHead } from "@/components/kid/KidUI";
import { useNow } from "@/hooks/useNow";
import { issMove, tideMove, windMove, type Move } from "@/lib/together";

export default function MovePage() {
  const now = useNow();
  const [i, setI] = useState(0);
  const d = now.status === "ready" ? now.data : null;
  const moves: (Move | null)[] = d ? [windMove(d.layers.coast?.wind), tideMove(d.layers.sea?.tide_trend), issMove(d.layers.space?.iss)] : [];
  const list = moves.filter((m): m is Move => m !== null);
  const m = list[i % Math.max(1, list.length)];
  const wind = d?.layers.coast?.wind ?? 0;

  return (
    <KidPage>
      <PageHead icon={PersonStanding} title="몸 놀이" sub="지금 제주 바람 · 바다 · 우주 집을 몸으로 따라 해요. 큰 화면에 띄우고 함께!" say="다 같이 일어나 볼까?" mood="hi" />
      <KidCard className="grid min-h-[60vh] place-items-center gap-4 text-center">
        {!d ? (
          <p className="text-2xl">{now.status === "loading" ? "지금 제주 값을 받는 중이에요…" : "값을 받지 못했어요 —"}</p>
        ) : !m ? (
          <p className="text-2xl">지금은 따라 할 값이 없어요 —</p>
        ) : (
          <>
            <span key={m.title} className="rise-in inline-block text-[9rem] leading-none" aria-hidden="true" style={m.emoji.match(/🌿|🌳|🌪️/) ? { animation: `sway ${Math.max(0.4, 3 - wind * 0.25)}s ease-in-out infinite alternate` } : undefined}>
              {m.emoji}
            </span>
            <p className="text-4xl font-black sm:text-5xl">{m.title}</p>
            <p className="text-3xl font-bold text-[#e0661a] sm:text-4xl">{m.act}</p>
            <p className="text-lg text-muted">{m.why}</p>
            <div className="flex items-center gap-2">
              {list.map((x, k) => (
                <span key={x.title} className={`h-3 w-3 rounded-full ${k === i % list.length ? "bg-[#ff8a3d]" : "bg-[#f1e6d8]"}`} />
              ))}
            </div>
            <button type="button" onClick={() => setI((v) => v + 1)} className="squishy rounded-full bg-[#5a2a10] px-8 py-4 text-2xl font-bold text-white">
              다음 놀이 →
            </button>
          </>
        )}
      </KidCard>
      <p className="text-xs text-muted">주변을 넓게 비우고 해요. 값: 기상청 · 국립해양조사원 · 우주 집 위치(서버가 모은 시각 {d?.updated_at ?? "—"}).</p>
    </KidPage>
  );
}
