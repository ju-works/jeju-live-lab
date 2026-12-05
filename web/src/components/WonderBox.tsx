"use client";

// 궁금증 카드 상자 — 카드를 고르거나(모든 나이) 짧게 물어보면(저학년 · 고학년, 40자까지) 도감 이야기 안에서 2줄로 답해요.
// 자유 챗봇이 아니에요: 답은 lib/wonder.ts 가 도감(jeju.ts)의 검토한 문장에서만 골라요. 못 찾으면 "선생님께 물어보자".
// 아이가 쓴 글은 저장하지 않고 어디에도 보내지 않아요. 'AI로 말투 다듬기'를 켜면 답 문장만 서버 /ai/polish 로(횟수 제한 · 본인 키 없음).
import { ChevronRight, HelpCircle, Send } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import ArtCard from "@/components/ArtCard";
import HelperCard from "@/components/HelperCard";
import { SectionTitle, useAge } from "@/components/kid/KidUI";
import CrewAvatar from "@/components/CrewAvatar";
import { CREW, CREW_OF_CHAPTER } from "@/data/crew";
import { polishCards } from "@/lib/api";
import { APPROVED_TOPIC_ART, artSlot } from "@/lib/art";
import { askWonder, chapterOf, MAX_ASK, STORY_KEY, WONDER_FALLBACK, WONDERS, wonderLines, type WonderCard } from "@/lib/wonder";

type Answer = { card: WonderCard | null; n: number };

export default function WonderBox({ first }: { first?: string }) {
  const [age] = useAge();
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [text, setText] = useState("");
  const [useAi, setUseAi] = useState(false);
  const [ai, setAi] = useState<{ key: string; lines: string[] | null; note: string } | null>(null);

  // 오늘의 한 장을 맨 앞에
  const cards = first ? [...WONDERS].sort((a, b) => Number(b.chapter === first) - Number(a.chapter === first)) : WONDERS;
  const pick = (card: WonderCard | null) => setAnswer((a) => ({ card, n: (a?.n ?? 0) + 1 }));
  const ask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    pick(askWonder(text));
    setText(""); // 물어본 글은 남기지 않아요
  };

  const card = answer?.card ?? null;
  const base = card ? wonderLines(card, age) : [...WONDER_FALLBACK];
  const key = card ? `${card.chapter}|${age}` : "";
  useEffect(() => {
    if (!useAi || !card || ai?.key === key) return;
    let alive = true;
    const lines = wonderLines(card, age);
    polishCards(STORY_KEY[age], lines.map((t, i) => ({ id: `${card.chapter}-${i}`, text: t })))
      .then((r) => {
        if (!alive) return;
        const ok = r.mode === "ai" && r.items.some((i) => i.polished);
        setAi({ key, lines: ok ? r.items.map((i) => i.text) : null, note: ok ? "" : `AI를 쓸 수 없어서 검토한 문장 그대로 보여 줘요. (${r.reason || "이유 모름"})` });
      })
      .catch((e) => alive && setAi({ key, lines: null, note: `AI를 쓸 수 없어서 검토한 문장 그대로 보여 줘요. (${e instanceof Error ? e.message : String(e)})` }));
    return () => {
      alive = false;
    };
    // card · age 는 key 에 담겨 있어요.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useAi, key]);
  const polished = useAi && ai?.key === key ? ai.lines : null;
  const lines = polished ?? base;
  const ch = card ? chapterOf(card) : undefined;
  const crew = CREW[(card && CREW_OF_CHAPTER[card.chapter]) || "sprout"];

  return (
    <section className="grid gap-3 rounded-[28px] bg-white p-5 shadow-[0_6px_0_rgba(232,98,26,0.08)]" aria-labelledby="wonder-h">
      <div id="wonder-h">
        <SectionTitle icon={HelpCircle} title="궁금증 카드" sub={age === "kid" ? "선생님과 함께 카드를 골라 봐요" : "카드를 고르거나 짧게 물어봐. 도감에 있는 이야기로 2줄 답해 줄게."} />
      </div>

      <ul className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-2" aria-label="궁금증 카드 고르기">
        {cards.map((w, i) => {
          const c = chapterOf(w);
          if (!c) return null;
          const on = card?.chapter === w.chapter;
          return (
            <li key={w.chapter} className="rise-in w-44 shrink-0 snap-start" style={{ "--d": `${Math.min(i, 8) * 50}ms` } as React.CSSProperties}>
              <button type="button" onClick={() => pick(w)} aria-pressed={on} className={`art-card grid h-full w-full overflow-hidden rounded-[22px] bg-[#fff8ee] text-left ${on ? "ring-[3px] ring-[#ff8a3d]" : ""}`}>
              <ArtCard slot={APPROVED_TOPIC_ART[w.chapter] ?? artSlot("wonder", w.chapter)} fallback={`/jeju/${w.chapter}.svg`} emoji={c.emoji} className="aspect-[8/5] w-full" />
                <span className="p-3 text-sm font-medium leading-snug">{c.question}</span>
              </button>
            </li>
          );
        })}
      </ul>

      {age !== "kid" && (
        <form onSubmit={ask} className="flex gap-2">
          <label htmlFor="wonder-ask" className="sr-only">
            짧게 물어보기
          </label>
          <input
            id="wonder-ask"
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, MAX_ASK))}
            maxLength={MAX_ASK}
            placeholder="예: 제주 돌에는 왜 구멍이 있어?"
            autoComplete="off"
            className="min-h-12 min-w-0 flex-1 rounded-full border-2 border-[#f1e6d8] bg-white px-4 text-base outline-none focus:border-[#ff8a3d]"
          />
          <button type="submit" className="squishy flex min-h-12 shrink-0 items-center gap-1 rounded-full bg-[#ff8a3d] px-5 font-bold text-white">
            <Send size={16} aria-hidden="true" /> 물어보기
          </button>
        </form>
      )}

      {answer && (
        <div key={answer.n} className="swap-in grid gap-2 rounded-[22px] bg-[#fff8ee] p-3" role="status" aria-live="polite">
          <div className="flex items-start gap-3">
            <CrewAvatar id={crew.id} size={60} className="boing" />
            <p className="grid min-w-0 gap-0.5 leading-snug" data-testid="wonder-answer">
              <b className="text-xs" style={{ color: crew.color }}>
                {crew.name}
                {ch && ` · 제${ch.no}장 ${ch.title}`}
              </b>
              {lines.slice(0, 2).map((l) => (
                <span key={l} className={`${age === "kid" ? "text-lg" : "text-base"} font-medium`}>
                  {l}
                </span>
              ))}
              {ch && age !== "kid" && (
                <span className="mt-1 w-fit rounded-xl bg-white px-2.5 py-1 text-xs font-bold text-[#5a2e14]">
                  핵심 요약 · {ch.science}
                </span>
              )}
            </p>
          </div>
          {card && ch && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              <Link href={`/jeju/${ch.id}`} className="flex items-center gap-0.5 font-bold text-[#e8621a] underline-offset-2 hover:underline">
                도감에서 더 보기 <ChevronRight size={14} aria-hidden="true" />
              </Link>
              <label className="flex items-center gap-1.5 text-muted">
                <input type="checkbox" checked={useAi} onChange={(e) => setUseAi(e.target.checked)} />
                AI로 말투 다듬기
              </label>
              {polished && <span className="text-muted">🤖 AI가 다듬은 말이에요 · 내용은 도감 문장 그대로</span>}
              {useAi && !polished && ai?.key === key && ai.note && <span className="text-muted">{ai.note}</span>}
            </div>
          )}
          {card && ch && <HelperCard kind="wonder" mascot={crew.id} topic={ch.question} facts={[...base, `이름 붙이기: ${ch.science}`]} />}
        </div>
      )}
      <p className="text-xs text-muted">물어본 글은 저장하지 않고, AI에도 보내지 않아요. 답은 도감의 출처 있는 이야기에서만 골라요.</p>
    </section>
  );
}
