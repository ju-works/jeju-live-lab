"use client";

// 칭찬 스티커: 정해진 칭찬 4가지만(자유 글 없음). 붙이기는 선생님 열쇠로, 아이는 받은 수만 봐요. 순위 없음.
import { useEffect, useState } from "react";
import { addPraise, getPraise, type PraiseKey } from "@/lib/api";

export const PRAISES: { key: PraiseKey; emoji: string; label: string }[] = [
  { key: "look", emoji: "🔍", label: "자세히 봤어!" },
  { key: "question", emoji: "❓", label: "좋은 질문이야!" },
  { key: "idea", emoji: "💡", label: "생각이 반짝!" },
  { key: "brave", emoji: "💪", label: "끝까지 해냈어!" },
];

/** 선생님 화면: 친구 노트 옆 스티커 단추 */
export function PraiseButtons({ code, teacherKey, nickname, date }: { code: string; teacherKey: string; nickname: string; date: string }) {
  const [given, setGiven] = useState<Record<string, number>>({});
  const [err, setErr] = useState("");
  const give = (k: PraiseKey) =>
    addPraise(code, teacherKey, nickname, date, k)
      .then(() => setGiven((g) => ({ ...g, [k]: (g[k] ?? 0) + 1 })))
      .catch((e) => setErr(e instanceof Error ? e.message : "못 붙였어요."));
  return (
    <span className="flex flex-wrap items-center gap-1" aria-label={`${nickname} 칭찬 스티커`}>
      {PRAISES.map((p) => (
        <button key={p.key} type="button" onClick={() => give(p.key)} title={p.label} aria-label={`${p.label} 붙이기`} className="squishy rounded-full bg-[#fff4e2] px-2 py-0.5 text-xs">
          {p.emoji}
          {given[p.key] ? <b className="ml-0.5 text-[#e0661a]">+{given[p.key]}</b> : null}
        </button>
      ))}
      {err && <span className="text-xs text-[#c0392b]">{err}</span>}
    </span>
  );
}

/** 아이 화면: 내가 받은 칭찬 스티커 */
export function MyPraise({ code, nickname }: { code: string; nickname: string }) {
  const [got, setGot] = useState<Record<PraiseKey, number> | null>(null);
  useEffect(() => {
    getPraise(code, nickname)
      .then((r) => setGot(r.stickers))
      .catch(() => setGot(null));
  }, [code, nickname]);
  const total = got ? Object.values(got).reduce((a, b) => a + b, 0) : 0;
  return (
    <div className="grid gap-1 rounded-2xl bg-[#fff8ee] p-3 text-sm" aria-label="내가 받은 칭찬 스티커">
      <b>🌟 내가 받은 칭찬 스티커</b>
      {total === 0 ? (
        <span className="text-muted">아직 없어요. 노트를 내면 선생님이 칭찬 스티커를 붙여 줄 수 있어요.</span>
      ) : (
        <span className="flex flex-wrap gap-2">
          {PRAISES.filter((p) => got![p.key] > 0).map((p) => (
            <span key={p.key} className="rounded-full bg-white px-2 py-0.5 shadow-sm">
              {p.emoji} {p.label} <b>×{got![p.key]}</b>
            </span>
          ))}
        </span>
      )}
    </div>
  );
}
