// 궁금증 카드 — 자유 챗봇이 아니라, 도감에 이미 있는(출처 확인 · 검토한) 이야기 안에서만 2줄로 답해요.
// - 카드를 고르거나 짧게 물어보면(글자 40자까지) 낱말로 카드를 찾아요. 못 찾으면 "선생님께 물어보자".
// - 아이가 쓴 글은 저장하지 않고, 서버나 AI 에 보내지 않아요. AI 말투 다듬기는 답 문장만 /ai/polish 로 보내요(켰을 때만).
// - 앱(app/lib/models/wonder.dart)도 같은 규칙 · 같은 wonders.json 을 써요.
import data from "@/data/wonders.json";
import { CHAPTERS, type Chapter } from "@/data/jeju";
import type { Band } from "@/lib/ageBand";

export type WonderCard = { chapter: string; keywords: string[] };
export const WONDERS: WonderCard[] = data.cards;
export const WONDER_FALLBACK = data.fallback as [string, string];
export const MAX_ASK = 40;

/** 나이 구분 → 도감 이야기 칸(= /ai/polish 의 age 값) */
export const STORY_KEY: Record<Band, "k" | "g12" | "g34"> = { kid: "k", low: "g12", high: "g34" };

export const normalize = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** 문장 나누기(마침표 · 물음표 · 느낌표 뒤) */
export function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((t) => t.trim())
    .filter(Boolean);
}

export function chapterOf(card: WonderCard): Chapter | undefined {
  return CHAPTERS.find((c) => c.id === card.chapter);
}

/** 답 2줄: 그 장의 나이별 이야기 앞 두 문장(새 사실을 만들지 않아요). */
export function wonderLines(card: WonderCard, band: Band): string[] {
  const ch = chapterOf(card);
  return ch ? sentences(ch.story[STORY_KEY[band]]).slice(0, 2) : [...WONDER_FALLBACK];
}

/** 짧은 질문 → 가장 잘 맞는 카드(맞은 낱말 길이 합이 큰 것). 없으면 null. */
export function askWonder(text: string, cards: WonderCard[] = WONDERS): WonderCard | null {
  const q = normalize(text.slice(0, MAX_ASK));
  if (q.length < 1) return null;
  let best: WonderCard | null = null;
  let bestScore = 0;
  for (const card of cards) {
    const score = card.keywords.reduce((sum, k) => (q.includes(normalize(k)) ? sum + normalize(k).length : sum), 0);
    if (score > bestScore) {
      best = card;
      bestScore = score;
    }
  }
  return best;
}
