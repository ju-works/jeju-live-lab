"use client";

// 모둠 역할 카드(선생님 큰 화면): 2~4명이 관찰자 · 기록자 · 질문자 · 발표자를 돌려 맡아요. 이름 없이 1번 · 2번…
// 할 일 한 줄에 오늘 실시간 값이 들어가요(값이 없으면 "—").
import { useState } from "react";
import { useNow } from "@/hooks/useNow";
import { num } from "@/lib/format";

export const ROLES = ["observer", "recorder", "asker", "speaker"] as const;
export type Role = (typeof ROLES)[number];

/** 모둠 인원 · 돌린 횟수 → 사람마다 맡을 역할(2명이면 두 개씩, 3명이면 한 명이 두 개) */
export function rolesFor(size: number, turn: number): Role[][] {
  const out: Role[][] = Array.from({ length: size }, () => []);
  ROLES.forEach((r, i) => out[(i + turn) % size].push(r));
  return out;
}

export function GroupRoles() {
  const [size, setSize] = useState(4);
  const [turn, setTurn] = useState(0);
  const now = useNow();
  const c = now.status === "ready" ? now.data.layers.coast : null;
  const INFO: Record<Role, { emoji: string; name: string; todo: string }> = {
    observer: { emoji: "👀", name: "관찰자", todo: "창밖 하늘 · 나무를 보고 바람이 어떤지 말해요." },
    recorder: { emoji: "✏️", name: "기록자", todo: `오늘 값(기온 ${num(c?.temp, "℃")} · 바람 ${num(c?.wind, " m/s")})을 노트에 적어요.` },
    asker: { emoji: "❓", name: "질문자", todo: "“왜 그럴까?” 질문을 하나 만들어요." },
    speaker: { emoji: "📣", name: "발표자", todo: "모둠 생각을 한 문장으로 반에 말해요." },
  };
  return (
    <section className="grid gap-3 rounded-card border border-line bg-surface p-4" aria-label="모둠 역할 카드">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">🧩 모둠 역할 카드</h2>
        <div className="flex items-center gap-1" role="group" aria-label="모둠 인원">
          {[2, 3, 4].map((n) => (
            <button key={n} type="button" onClick={() => { setSize(n); setTurn(0); }} aria-pressed={size === n} className={`rounded-full px-3 py-1 text-sm font-bold ${size === n ? "bg-[#5a2a10] text-white" : "bg-[#f1e6d8]"}`}>
              {n}명
            </button>
          ))}
        </div>
      </div>
      <ul className={`grid gap-2 ${size === 4 ? "sm:grid-cols-4" : size === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
        {rolesFor(size, turn).map((roles, i) => (
          <li key={i} className="rise-in grid content-start gap-2 rounded-2xl bg-[#fff8ee] p-3">
            <b className="text-sm text-muted">{i + 1}번 친구</b>
            {roles.map((r) => (
              <p key={r} className="grid gap-0.5">
                <b className="text-lg">{INFO[r].emoji} {INFO[r].name}</b>
                <span className="text-sm">{INFO[r].todo}</span>
              </p>
            ))}
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => setTurn((t) => t + 1)} className="w-fit rounded-full bg-[#ff8a3d] px-4 py-2 font-bold text-white">
        🔄 역할 돌리기
      </button>
      <p className="text-xs text-muted">이름은 적지 않아요. 활동이 끝나면 역할을 돌려서 모두 네 가지를 해 봐요.</p>
    </section>
  );
}
