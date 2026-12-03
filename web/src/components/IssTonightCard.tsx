// 오늘 밤 우주 집 보기 카드: 다음에 맨눈으로 볼 수 있는 통과의 시각 · 방향 · 높이(주먹 수) · 시간.
// /play/iss 화면과 인쇄용 "가족과 함께 창밖 보기" 카드(/play/iss/card)가 같이 씁니다.
import { fists, kstClock, kstDay, type Pass } from "@/lib/passes";
import { compassName } from "@/lib/scene";

/** "북서" 같은 방향 이름 → 각도(북 0, 시계 방향). 방향 이름은 compassName 과 같은 16방위. */
function dirDeg(name: string): number {
  for (let d = 0; d < 360; d += 22.5) if (compassName(d) === name) return d;
  return 0;
}

/** 하늘 지도처럼 위가 북쪽인 작은 나침반: 나타나는 쪽(초록) → 사라지는 쪽(주황). */
function DirDial({ from, to }: { from: string; to: string }) {
  const p = (name: string, r: number) => {
    const a = (dirDeg(name) * Math.PI) / 180;
    return { x: Math.sin(a) * r, y: -Math.cos(a) * r };
  };
  const a = p(from, 34);
  const b = p(to, 34);
  return (
    <svg viewBox="-50 -50 100 100" className="h-28 w-28 shrink-0" aria-hidden="true">
      <circle r="44" fill="#eef1ff" stroke="#2f45c4" strokeOpacity="0.3" strokeWidth="2" />
      {[
        ["북", 0, -36],
        ["동", 36, 0],
        ["남", 0, 36],
        ["서", -36, 0],
      ].map(([t, x, y]) => (
        <text key={t as string} x={x as number} y={y as number} textAnchor="middle" dominantBaseline="middle" fontSize="9" fill="#56636a" fontWeight="bold">
          {t}
        </text>
      ))}
      <path d={`M${a.x} ${a.y} Q 0 0 ${b.x} ${b.y}`} fill="none" stroke="#ffb703" strokeWidth="3" strokeDasharray="4 4" strokeLinecap="round" />
      <circle cx={a.x} cy={a.y} r="6" fill="#5fa85a" stroke="#fff" strokeWidth="2" />
      <circle cx={b.x} cy={b.y} r="6" fill="#c9500c" stroke="#fff" strokeWidth="2" />
    </svg>
  );
}

export default function IssTonightCard({ pass, clock, cloudy = false, family = false }: { pass: Pass | null; clock: Date; cloudy?: boolean; family?: boolean }) {
  if (!pass) {
    return (
      <div className="rounded-card border border-line bg-surface p-4">
        <h2 className="font-bold">오늘 밤 우주 집 보기</h2>
        <p className="pt-1 text-sm text-muted">앞으로 이틀 동안은 어두운 하늘에 높이 지나가는 때가 없어요. 낮에 지나가는 우주 집은 하늘이 밝아서 안 보여요.</p>
      </div>
    );
  }
  const n = fists(pass.maxElevation);
  const mins = Math.round((pass.start.getTime() - clock.getTime()) / 60000);
  const until = mins <= 0 ? "지금!" : mins < 60 ? `${mins}분 뒤` : `${Math.floor(mins / 60)}시간 ${mins % 60}분 뒤`;
  return (
    <div className={`grid gap-3 rounded-card border-2 border-space/40 bg-surface p-4 ${family ? "print:border-ink" : ""}`}>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-bold">{family ? "가족과 함께 창밖 보기" : "오늘 밤 우주 집 보기"}</h2>
        {!family && <span className="text-sm text-muted">{until}</span>}
      </div>
      <p className="text-4xl font-bold text-space">
        {kstDay(pass.start)} {kstClock(pass.start)}
      </p>
      <div className="flex items-center gap-3">
        <DirDial from={pass.startDir} to={pass.endDir} />
        <ul className="grid gap-1.5 text-lg">
          <li>
            <b className="text-[#3f8a3a]">{pass.startDir}</b>쪽에서 나타나 → <b className="text-energy">{pass.endDir}</b>쪽으로
          </li>
          <li>
            가장 높이: 팔 뻗고 주먹 <b>{n}개</b> <span aria-hidden="true">{"✊".repeat(Math.min(n, 9))}</span>
          </li>
          <li>
            약 <b>{pass.visibleMinutes}분</b> 동안 보여요
          </li>
        </ul>
      </div>
      <p className="text-sm text-muted">
        깜빡이지 않는 밝은 별이 천천히 하늘을 가로지르면 우주 집이에요. {cloudy ? "지금 하늘이 흐려서 구름에 가릴 수도 있어요." : ""}
      </p>
      {family && (
        <ol className="grid gap-1 border-t border-dashed border-line pt-3 text-base">
          <li>□ 5분 전에 어른과 함께 창가나 마당으로 나가요.</li>
          <li>□ {pass.startDir}쪽 하늘을 보며 기다려요.</li>
          <li>□ 보았으면 몇 시 몇 분에 봤는지 적어요: ____시 ____분</li>
          <li>□ 우주 집 모양을 그려 봐요.</li>
        </ol>
      )}
    </div>
  );
}
