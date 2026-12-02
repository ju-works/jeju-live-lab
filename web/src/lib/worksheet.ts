// 학습지 만들기(AI 없음): 미션 템플릿 + 오늘의 실제 값. 순수 함수라 화면 없이 테스트합니다.
import type { Chapter } from "@/data/jeju";
import type { Age, Mission } from "@/data/missions";
import { jejuLive } from "@/lib/jeju";
import type { AgeKey } from "@/lib/eyeLevel";
import { stories } from "@/lib/eyeLevel";
import { num, tideTrendLabel } from "@/lib/format";
import { liveAnswer } from "@/lib/missions";
import type { JejuNow } from "@/lib/now";

export const AGE_KEY: Record<Age, AgeKey> = { 유치원: "k", "1~2학년": "g12", "3~4학년": "g34", "5학년": "g5" };

export type ObservationRow = { label: string; value: string; source: string };

/** 학습지 "1. 관찰" 칸에 자동으로 들어가는 오늘 값. 받지 못한 값은 빈칸으로 두고 아이가 적게 합니다. */
export function observationRows(data: JejuNow | null): ObservationRow[] {
  const c = data?.layers.coast;
  const h = data?.layers.hallasan;
  const sea = data?.layers.sea;
  const sky = data?.layers.sky;
  const blank = (v: string) => (v === "—" ? "______" : v);
  return [
    { label: "제주시 기온", value: blank(num(c?.temp, "℃")), source: "기상청" },
    { label: "제주시 바람", value: blank(num(c?.wind, " m/s")), source: "기상청" },
    { label: "하늘 상태", value: c?.sky_label ?? "______", source: "기상청" },
    { label: "한라산 쪽 기온", value: blank(num(h?.temp, "℃")), source: "기상청 (5km 칸)" },
    { label: "제주항 물 높이", value: sea?.tide_cm != null ? `${Math.round(sea.tide_cm)} cm · ${tideTrendLabel(sea.tide_trend)}` : "______", source: "국립해양조사원" },
    { label: "해 뜸 · 해 짐", value: sky?.sunrise && sky?.sunset ? `${sky.sunrise} · ${sky.sunset}` : "______", source: "한국천문연구원" },
    { label: "달 나이", value: blank(num(sky?.moon_age, "일")), source: "한국천문연구원" },
  ];
}

export type Worksheet = {
  title: string;
  age: Age;
  question: string;
  howToCheck: string;
  reading: string[];
  observation: ObservationRow[];
  answerKey: string | null;
  theory: string;
  futureQuestion: string;
  dataTime: string;
  demo: boolean;
};

const FUTURE_Q: Record<Mission["lab"], string> = {
  energy: "내가 제주 에너지 연구원이라면, 오늘 날씨로 무엇을 해 보고 싶나요?",
  space: "내가 제주 우주 연구원이라면, 위성으로 무엇을 찍어 보고 싶나요?",
  earth: "내가 제주 바다·한라산 연구원이라면, 무엇을 매일 재 보고 싶나요?",
  bio: "내가 제주 바이오 연구원이라면, 어떤 식물의 힘을 찾아보고 싶나요?",
};

export function buildWorksheet(mission: Mission, age: Age, data: JejuNow | null, sunAltitude: number | null): Worksheet {
  const reading = data ? stories(data, AGE_KEY[age], sunAltitude).filter((s) => s.engine === mission.lab).map((s) => s.text) : [];
  return {
    title: mission.title,
    age,
    question: mission.question,
    howToCheck: mission.howToCheck,
    reading,
    observation: observationRows(data),
    answerKey: liveAnswer(mission.answerFrom, data, sunAltitude ?? undefined),
    theory: mission.theory,
    futureQuestion: FUTURE_Q[mission.lab],
    dataTime: data?.updated_at ? data.updated_at.slice(0, 16).replace("T", " ") : "",
    demo: Boolean(data?.demo),
  };
}

/** "오늘 바깥 관찰 참고" 한 줄. 판단은 선생님이 합니다(앱은 기상 값만 알려 줌). */
export function outdoorNote(data: JejuNow | null): string | null {
  const c = data?.layers.coast;
  if (!c) return null;
  if (c.pty != null && c.pty > 0) return `지금 제주시에 ${c.pty_label ?? "비·눈"} — 창가 관찰을 추천해요.`;
  if (c.wind != null && c.wind >= 14) return `지금 제주시 바람 초속 ${c.wind}m — 강풍이에요. 안에서 관찰을 추천해요.`;
  return "지금 제주시는 비·눈 없음, 강풍 아님 (기상청 값 기준).";
}

/** 제주 자연 교과서 한 장으로 만드는 학습지(같은 틀: 관찰 → 예측 → 확인 → 내 생각 → 미래 연결). */
export function buildChapterWorksheet(chapter: Chapter, age: Age, data: JejuNow | null, sunAltitude: number | null): Worksheet {
  const live = jejuLive(chapter.live, data, sunAltitude);
  return {
    title: `제${chapter.no}장 ${chapter.title}`,
    age,
    question: chapter.question,
    howToCheck: `해 보기 · ${chapter.activity.title}: ${chapter.activity.steps.join(" → ")}`,
    reading: [chapter.story[AGE_KEY[age]], ...chapter.jejuFacts],
    observation: observationRows(data),
    answerKey: live ? `${live.label}: ${live.value}` : null,
    theory: chapter.science,
    futureQuestion: FUTURE_Q[chapter.lab],
    dataTime: data?.updated_at ? data.updated_at.slice(0, 16).replace("T", " ") : "",
    demo: Boolean(data?.demo),
  };
}
