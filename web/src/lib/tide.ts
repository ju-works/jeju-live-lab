// 밀물·썰물 하루 그래프 놀이: 오늘 조위 예측표(1시간 간격)로 가장 낮은 때를 찾고 예측을 채점합니다. 순수 함수.
export type TidePoint = { h: number; cm: number }; // h: 그날 0시부터 시간(0~23)

/** 서버 tide_predicted → 값이 있는 시간만. "2026-12-01 05:00" 의 시를 씁니다. */
export function tideSeries(pred: { at: string; tide_cm: number | null }[] | null | undefined): TidePoint[] {
  return (pred ?? [])
    .filter((p) => p.tide_cm != null && /\d{2}:\d{2}$/.test(p.at))
    .map((p) => ({ h: Number(p.at.slice(-5, -3)), cm: p.tide_cm as number }))
    .sort((a, b) => a.h - b.h);
}

/** 물이 가장 낮아지는 때(앞뒤보다 낮은 점). 보통 하루에 두 번. 끝 점은 넣지 않아요. */
export function lowTides(s: TidePoint[]): TidePoint[] {
  return s.filter((p, i) => i > 0 && i < s.length - 1 && p.cm <= s[i - 1].cm && p.cm < s[i + 1].cm);
}

/** 예측(시) 채점: 가장 가까운 썰물 때와 몇 시간 차이인지. 1시간 안이면 맞힘. */
export function judgeTide(s: TidePoint[], guess: number): { low: TidePoint; diff: number; ok: boolean } | null {
  const lows = lowTides(s);
  if (!lows.length) return null;
  const low = lows.reduce((a, b) => (Math.abs(b.h - guess) < Math.abs(a.h - guess) ? b : a));
  const diff = Math.round(Math.abs(low.h - guess) * 10) / 10;
  return { low, diff, ok: diff <= 1 };
}
