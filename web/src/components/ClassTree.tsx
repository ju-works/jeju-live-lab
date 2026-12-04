"use client";

// 학급 귤 나무: 반에 낸 탐구 노트 1편 = 귤 1개. 반 전체 숫자만(이름 · 순위 없음), 협동으로 나무가 자라요.
import { useCallback, useEffect, useState } from "react";
import { getTree } from "@/lib/api";

export const TREE_STAGES = [
  { at: 0, name: "씨앗", say: "우리 반 씨앗을 심었어요. 노트를 내면 자라요!" },
  { at: 10, name: "새싹", say: "새싹이 났어요!" },
  { at: 30, name: "어린 나무", say: "줄기가 쑥쑥 자랐어요." },
  { at: 60, name: "꽃 핀 나무", say: "하얀 귤꽃이 피었어요." },
  { at: 100, name: "귤 열린 나무", say: "귤이 주렁주렁 열렸어요!" },
  { at: 150, name: "다 자란 귤 나무", say: "다 함께 해냈어요! 🎉 학급 축하!" },
] as const;

/** 귤 수 → 지금 단계 · 다음 단계 · 다음까지 남은 귤 */
export function treeStage(n: number) {
  const i = TREE_STAGES.findLastIndex((s) => n >= s.at);
  const next = TREE_STAGES[i + 1] ?? null;
  return { index: i, stage: TREE_STAGES[i], next, left: next ? next.at - n : 0 };
}

/** 단계별 나무 그림(SVG) */
function TreeArt({ index, n }: { index: number; n: number }) {
  const fruits = index >= 4 ? Math.min(24, Math.max(3, Math.round((n - 100) / 3) + 6)) : 0;
  const crown = [0, 0, 34, 50, 58, 64][index];
  const trunkH = [0, 18, 46, 62, 70, 74][index];
  const spots = Array.from({ length: fruits }, (_, k) => {
    const a = (k * 137.5 * Math.PI) / 180;
    const r = crown * 0.75 * Math.sqrt((k + 0.5) / Math.max(fruits, 1));
    return { x: 100 + r * Math.cos(a), y: 150 - trunkH - crown * 0.2 + r * Math.sin(a) * 0.8 };
  });
  return (
    <svg viewBox="0 0 200 200" className="mx-auto w-full max-w-[14rem]" role="img" aria-label={`학급 귤 나무 ${TREE_STAGES[index].name}`}>
      <ellipse cx="100" cy="172" rx="70" ry="12" fill="#c9a57a" />
      {index === 0 && <ellipse cx="100" cy="166" rx="7" ry="5" fill="#8a5a2b" />}
      {index >= 1 && <rect x="96" y={168 - trunkH} width="8" height={trunkH} rx="3" fill="#8a5a2b" />}
      {index === 1 && (
        <>
          <ellipse cx="90" cy="148" rx="10" ry="5" fill="#5bb36a" transform="rotate(-25 90 148)" />
          <ellipse cx="110" cy="148" rx="10" ry="5" fill="#5bb36a" transform="rotate(25 110 148)" />
        </>
      )}
      {index >= 2 && <ellipse cx="100" cy={160 - trunkH - crown * 0.2} rx={crown} ry={crown * 0.8} fill="#3f9a55" />}
      {index === 3 && [-30, -8, 18, 34, 0].map((dx, k) => <circle key={k} cx={100 + dx} cy={150 - trunkH - (k % 2) * 14} r="4" fill="#fff" stroke="#f3d27a" />)}
      {spots.map((p, k) => (
        <circle key={k} cx={p.x} cy={p.y} r="5.5" fill="#ff8a3d" stroke="#e0661a" />
      ))}
    </svg>
  );
}

/** 학급 귤 나무 카드. big = 선생님 큰 화면 */
export function ClassTree({ code, big = false }: { code: string; big?: boolean }) {
  const [n, setN] = useState<number | null>(null);
  const [err, setErr] = useState("");
  const load = useCallback(() => getTree(code).then((r) => setN(r.oranges)).catch((e) => setErr(e instanceof Error ? e.message : "못 받았어요.")), [code]);
  useEffect(() => {
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [load]);
  const s = treeStage(n ?? 0);
  return (
    <section className={`grid gap-2 rounded-card border border-line bg-surface p-4 ${big ? "" : "text-sm"}`} aria-label="학급 귤 나무">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <b className={big ? "text-lg" : ""}>🌳 우리 반 귤 나무 · {s.stage.name}</b>
        <span className="text-muted">모인 귤 {n ?? "—"}개</span>
      </div>
      <div className={big ? "grid items-center gap-3 sm:grid-cols-[14rem_minmax(0,1fr)]" : "grid gap-2"}>
        <TreeArt index={s.index} n={n ?? 0} />
        <div className="grid gap-1">
          <p className={big ? "text-lg font-bold" : "font-bold"}>{s.stage.say}</p>
          {s.next && (
            <p>
              다음 <b>{s.next.name}</b>까지 귤 <b>{s.left}개</b>! 다 같이 탐구 노트를 내 봐요.
            </p>
          )}
          <p className="text-xs text-muted">우리 반에 낸 탐구 노트 한 편 = 귤 1개. 누가 몇 개 냈는지는 보이지 않아요.</p>
          {err && <p className="text-xs text-[#c0392b]">{err}</p>}
        </div>
      </div>
    </section>
  );
}
