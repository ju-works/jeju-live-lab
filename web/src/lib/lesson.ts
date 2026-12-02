// 선생님 큰 화면 수업 모드: 미션이나 제주 교과서 한 장을 "한 화면에 한 단계"로 나눕니다(AI 없음, 순수 함수).
// 흐름은 학습 원칙 그대로: 질문 → 예측(투표/생각 나누기) → 확인(실제 값) → 이야기 → 이름 붙이기 → 미래 연결.
import type { Chapter } from "@/data/jeju";
import type { Mission } from "@/data/missions";
import type { AgeKey } from "@/lib/eyeLevel";
import { jejuLive, type Live } from "@/lib/jeju";
import { liveAnswer } from "@/lib/missions";
import type { JejuNow } from "@/lib/now";

export type Step =
  | { kind: "question"; emoji: string; title: string; question: string; image?: string }
  | { kind: "vote"; prompt: string; options: string[] }
  | { kind: "talk"; prompt: string; seconds: number }
  | { kind: "check"; text: string }
  | { kind: "reveal"; label: string; value: string | null; note?: string; series?: Live["series"] }
  | { kind: "story"; text: string }
  | { kind: "facts"; facts: string[] }
  | { kind: "activity"; title: string; steps: string[]; minutes: number }
  | { kind: "name"; name: string }
  | { kind: "future"; text: string; career: string };

export const STEP_TITLE: Record<Step["kind"], string> = {
  question: "오늘의 질문",
  vote: "예측해요",
  talk: "생각 나누기",
  check: "어떻게 확인할까?",
  reveal: "오늘 제주의 실제 데이터",
  story: "이야기",
  facts: "제주 이야기",
  activity: "해 보기",
  name: "이름 붙이기",
  future: "미래 연결",
};

export const YES_NO = ["🙆 그럴 것 같아요", "🤷 잘 모르겠어요", "🙅 아닐 것 같아요"];

/**
 * 질문에 맞는 예측 방법.
 * - "A일까, B일까?" → 보기 A · B (+ 잘 모르겠어요). 앞부분은 뒷부분 중 가장 짧은 것과 같은 낱말 수만 남겨요("바다 쪽에서 올까, 한라산 쪽에서 올까").
 * - "몇 …?" "왜 …?" 처럼 고를 수 없는 질문 → 생각 나누기(타이머).
 * - 그 밖(그럴까?) → 그럴 것 같아요 · 잘 모르겠어요 · 아닐 것 같아요.
 */
export function predictStep(question: string): Step {
  const sentences = question.split(/(?<=[?!])\s+/);
  for (const sentence of sentences) {
    const parts = sentence.replace(/\?$/, "").split(/,\s*/);
    if (parts.length >= 2 && parts.every((p) => /까$/.test(p.trim()))) {
      const last = Math.min(...parts.slice(1).map((p) => p.trim().split(/\s+/).length));
      const options = parts.map((p, i) => {
        const words = p.trim().split(/\s+/);
        return `${"①②③④"[i]} ${(i === 0 ? words.slice(-last) : words).join(" ")}`;
      });
      return { kind: "vote", prompt: question, options: [...options, "🤷 잘 모르겠어요"] };
    }
  }
  if (/몇|왜|어떻게|무엇|누가/.test(question)) return { kind: "talk", prompt: question, seconds: 30 };
  return { kind: "vote", prompt: question, options: YES_NO };
}

export function missionLesson(m: Mission, data: JejuNow | null, sunAltitude: number | null): Step[] {
  const answer = liveAnswer(m.answerFrom, data, sunAltitude ?? undefined);
  return [
    { kind: "question", emoji: "🤔", title: m.title, question: m.question, image: m.image },
    predictStep(m.question),
    { kind: "check", text: m.howToCheck },
    {
      kind: "reveal",
      label: "오늘의 정답",
      value: answer,
      note: answer ? undefined : m.answerFrom === "none" ? "실제 데이터가 아니라 직접 관찰해서 확인하는 미션이에요." : "지금은 데이터로 확인할 수 없어요.",
    },
    { kind: "name", name: m.theory },
    { kind: "future", text: m.futureLink, career: m.career },
  ];
}

export function chapterLesson(c: Chapter, data: JejuNow | null, sunAltitude: number | null, age: AgeKey): Step[] {
  const live = jejuLive(c.live, data, sunAltitude);
  const steps: Step[] = [
    { kind: "question", emoji: c.emoji, title: `제${c.no}장 ${c.title}`, question: c.question },
    { kind: "talk", prompt: c.question, seconds: 60 },
  ];
  if (live) steps.push({ kind: "reveal", label: live.label, value: live.value, note: live.note, series: live.series });
  steps.push(
    { kind: "story", text: c.story[age] },
    { kind: "facts", facts: c.jejuFacts },
    { kind: "activity", title: c.activity.title, steps: c.activity.steps, minutes: c.activity.minutes },
    { kind: "name", name: c.science },
    { kind: "future", text: c.future, career: c.career },
  );
  return steps;
}

/** 투표 칸 하나 바꾸기(0 아래로 내려가지 않음). */
export function bump(counts: number[], i: number, d: number): number[] {
  return counts.map((n, j) => (j === i ? Math.max(0, n + d) : n));
}

/** 남은 초 → "1:05". */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
