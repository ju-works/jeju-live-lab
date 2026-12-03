"use client";

// AI 도우미 카드(채팅 아님): 단추를 누르면 서버 /ai/helper 가 '사실'(검토한 문장 · 오늘 관측값) 안에서
// 짧은 카드 {제목 · 설명 · 팁} 하나를 만들어 줘요. 키는 서버에만 있고, 실패하면 정해진 카드가 나와요.
// 탐구 노트(note) · 자연 도감(book) · 궁금증 카드(wonder)가 같이 써요.
import { Sparkles } from "lucide-react";
import { useState } from "react";
import CrewAvatar from "@/components/CrewAvatar";
import type { CrewId } from "@/data/crew";
import { aiHelper, helperFallback, type HelperCardData, type HelperKind } from "@/lib/api";

const BUTTON: Record<HelperKind, string> = { note: "오늘 관찰 한마디 받기", book: "한눈에 정리 카드", wonder: "설명 카드 만들기" };

export default function HelperCard({ kind, mascot, topic, facts }: { kind: HelperKind; mascot: CrewId; topic: string; facts: string[] }) {
  const key = JSON.stringify([kind, mascot, topic, facts]);
  const [state, setState] = useState<{ key: string; card: HelperCardData | null; busy: boolean }>({ key, card: null, busy: false });
  const now = state.key === key ? state : { key, card: null, busy: false }; // 내용이 바뀌면 처음부터

  const make = () => {
    setState({ key, card: null, busy: true });
    aiHelper({ kind, mascot, topic, facts })
      .catch((e) => helperFallback(kind, topic, facts, e instanceof Error ? e.message : String(e)))
      .then((card) => setState((s) => (s.key === key ? { key, card, busy: false } : s)));
  };

  if (!now.card)
    return (
      <button type="button" onClick={make} disabled={now.busy} className="squishy flex w-fit items-center gap-1.5 rounded-full bg-[#fff3e6] px-3.5 py-1.5 text-sm font-bold text-[#c0531a] disabled:opacity-60" data-helper={kind}>
        <Sparkles size={15} aria-hidden="true" /> {now.busy ? "만드는 중…" : BUTTON[kind]}
      </button>
    );
  const c = now.card;
  return (
    <div className="swap-in grid gap-1.5 rounded-[20px] bg-[#fffaf2] p-3 ring-1 ring-[#f3e2cc]" role="status" data-helper-card={c.mode}>
      <div className="flex items-start gap-2.5">
        <CrewAvatar id={mascot} size={44} />
        <p className="grid min-w-0 gap-0.5 leading-snug">
          <b className="text-sm">{c.title}</b>
          <span className="text-sm">{c.body}</span>
          <span className="text-sm font-light text-[#c0531a]">💡 {c.tip}</span>
        </p>
      </div>
      <p className="text-[11px] text-muted">{c.mode === "ai" ? "🤖 AI가 만든 카드예요 · 내용은 앱의 사실(도감 · 관측값) 안에서만" : `정해진 카드예요 (${c.reason || "AI 없이"})`}</p>
    </div>
  );
}
