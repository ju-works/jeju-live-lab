// 오늘 시간별 값 작은 그래프(예측 조위 등). 값은 받은 그대로 그립니다.
import type { Live } from "@/lib/jeju";

export default function Spark({ series, big = false }: { series: NonNullable<Live["series"]>; big?: boolean }) {
  const w = 320;
  const hgt = 70;
  const vs = series.map((p) => p.v);
  const min = Math.min(...vs);
  const max = Math.max(...vs);
  const x = (i: number) => (i / (series.length - 1)) * w;
  const y = (v: number) => hgt - ((v - min) / (max - min || 1)) * (hgt - 10) - 5;
  return (
    <div>
      <svg viewBox={`0 0 ${w} ${hgt}`} preserveAspectRatio="none" className={big ? "h-40 w-full" : "h-24 w-full"} role="img" aria-label="오늘 시간별 예측 물 높이 그래프">
        <polyline points={series.map((p, i) => `${x(i)},${y(p.v)}`).join(" ")} fill="none" stroke="var(--color-sea)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className={`flex justify-between font-mono text-muted ${big ? "text-base" : "text-[11px]"}`} aria-hidden="true">
        {series.filter((_, i) => i % 6 === 0).map((p) => (
          <span key={p.at}>{p.at}</span>
        ))}
        <span>{series[series.length - 1].at}</span>
      </div>
    </div>
  );
}

