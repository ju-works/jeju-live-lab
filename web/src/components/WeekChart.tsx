// 일주일 막대그래프 하나. 기록이 없는 날은 막대 없이 "—" 로 둡니다(지어내지 않음).
import { shortDate } from "@/lib/diary";

type Point = { date: string; v: number | null };

export default function WeekChart({ title, unit, color, digits, points }: { title: string; unit: string; color: string; digits: number; points: Point[] }) {
  const vs = points.map((p) => p.v).filter((v): v is number => v != null);
  const w = 280;
  const h = 110;
  const top = 18;
  const bottom = 22;
  const slot = w / points.length;
  const lo = vs.length ? Math.min(0, ...vs) : 0;
  const hi = vs.length ? Math.max(...vs, lo + 1) : 1;
  const y = (v: number) => top + (h - top - bottom) * (1 - (v - lo) / (hi - lo || 1));
  const zero = y(0);
  const summary = points.map((p) => `${shortDate(p.date)} ${p.v == null ? "기록 없음" : `${p.v.toFixed(digits)}${unit}`}`).join(", ");

  return (
    <figure className="grid gap-1 rounded-card border border-line bg-surface p-3">
      <figcaption className="flex items-baseline justify-between text-sm">
        <b>{title}</b>
        <span className="text-xs text-muted">{unit}</span>
      </figcaption>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full" role="img" aria-label={`${title} 일주일: ${summary}`}>
        <line x1="0" x2={w} y1={zero} y2={zero} stroke="var(--color-line)" />
        {points.map((p, i) => {
          const cx = i * slot + slot / 2;
          const label = shortDate(p.date).replace(/\(.\)/, "");
          if (p.v == null) {
            return (
              <g key={p.date}>
                <text x={cx} y={zero - 4} textAnchor="middle" fontSize="11" fill="var(--color-muted)">—</text>
                <text x={cx} y={h - 6} textAnchor="middle" fontSize="10" fill="var(--color-muted)">{label}</text>
              </g>
            );
          }
          const yv = y(p.v);
          return (
            <g key={p.date}>
              <rect x={cx - slot * 0.3} width={slot * 0.6} y={Math.min(yv, zero)} height={Math.max(1, Math.abs(zero - yv))} rx="3" fill={color} />
              <text x={cx} y={p.v >= 0 ? yv - 4 : yv + 12} textAnchor="middle" fontSize="10" fill="var(--color-ink)">{p.v.toFixed(digits)}</text>
              <text x={cx} y={h - 6} textAnchor="middle" fontSize="10" fill="var(--color-muted)">{label}</text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
