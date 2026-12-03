// 어른 확인 문제: 글로 적힌 두 수의 곱셈(예: "십칠 곱하기 육"). 아이가 실수로 누르고 들어가지 않게 하는 장치예요(보안 장치 아님).
const DIGIT = ["", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"];

/** 1~99 를 한글 수 읽기로(17 → 십칠, 40 → 사십) */
export function koreanNum(n: number): string {
  const t = Math.floor(n / 10);
  const o = n % 10;
  return `${t === 0 ? "" : t === 1 ? "십" : `${DIGIT[t]}십`}${DIGIT[o]}`;
}

export type GateQuestion = { text: string; answer: number };

/** rand: 0 이상 1 미만 수를 주는 함수(시험할 때 고정값을 넣어요) */
export function makeQuestion(rand: () => number = Math.random): GateQuestion {
  const a = 13 + Math.floor(rand() * 75); // 13~87
  const b = 3 + Math.floor(rand() * 7); // 3~9
  return { text: `${koreanNum(a)} 곱하기 ${koreanNum(b)}`, answer: a * b };
}

/** 세 번 틀리면 잠깐(30초) 쉬었다가 다시 */
export const MAX_TRIES = 3;
export const WAIT_MS = 30_000;
