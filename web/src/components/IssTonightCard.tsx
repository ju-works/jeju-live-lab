// 오늘 밤 우주 집 보기 카드: 다음에 맨눈으로 볼 수 있는 통과의 시각 · 방향 · 높이(주먹 수) · 시간.
// /play/iss 화면과 인쇄용 "가족과 함께 창밖 보기" 카드(/play/iss/card)가 같이 씁니다.
// 그림: 가장 높이 뜨는 쪽을 바라본 밤하늘. 나타나는 쪽 → 사라지는 쪽 길과, 그 높이만큼 쌓은 주먹(주먹 1개 ≈ 10도)을 실제 비율로 그려요.
import { Clock, Compass } from "lucide-react";
import Mascot from "@/components/Mascot";
import { fists, kstDay, type Pass } from "@/lib/passes";
import { compassName } from "@/lib/scene";

/** "북서" 같은 방향 이름 → 각도(북 0, 시계 방향). 방향 이름은 compassName 과 같은 16방위. */
function dirDeg(name: string): number {
  for (let d = 0; d < 360; d += 22.5) if (compassName(d) === name) return d;
  return 0;
}

/** "저녁 6시 47분"처럼 아이 말로 쓴 한국 시각. */
function friendlyTime(at: Date): string {
  const [h, m] = at.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Seoul" }).split(":").map(Number);
  const part = h < 6 ? "새벽" : h < 11 ? "아침" : h < 17 ? "낮" : h < 21 ? "저녁" : "밤";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${part} ${h12}시${m ? ` ${m}분` : ""}`;
}

const W = 360;
const HZ = 178; // 수평선 y
const SKY = 150; // 90도 높이에 해당하는 픽셀
const STARS = Array.from({ length: 46 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 127.1 + n * 311.7) * 43758.5453) % 1 + 1) % 1;
  return { x: r(1) * W, y: r(2) * (HZ - 30), s: r(3) > 0.85 ? 1.6 : 0.8 };
});

function Fist({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-9" y="-15.5" width="18" height="15" rx="5" fill="#f6c99b" stroke="#5a3b22" strokeWidth="1.2" />
      <path d="M-4 -15 v5 M0 -15 v5 M4 -15 v5" stroke="#5a3b22" strokeWidth="1" strokeLinecap="round" />
    </g>
  );
}

/** 가장 높이 뜨는 쪽을 바라본 밤하늘 그림. */
function SkyScene({ pass, n }: { pass: Pass; n: number }) {
  const peak = dirDeg(pass.peakDir);
  const rel = (name: string) => Math.max(-100, Math.min(100, ((dirDeg(name) - peak + 540) % 360) - 180));
  const xOf = (r: number) => W / 2 + (r / 100) * 150;
  const sx = xOf(rel(pass.startDir));
  const ex = xOf(rel(pass.endDir));
  const py = HZ - Math.max(18, (Math.min(90, pass.maxElevation) / 90) * SKY);
  const cy = 2 * py - HZ; // 2차 곡선이 py 를 지나도록
  const fistX = W / 2 + 22;
  // 움직이는 쪽 화살: 끝점 조금 앞(t=0.82)에서 곡선 방향으로
  const t = 0.82;
  const ax = (1 - t) ** 2 * sx + 2 * (1 - t) * t * (W / 2) + t * t * ex;
  const ay = (1 - t) ** 2 * HZ + 2 * (1 - t) * t * cy + t * t * HZ;
  const ang = (Math.atan2(2 * (1 - t) * (cy - HZ) + 2 * t * (HZ - cy), 2 * (1 - t) * (W / 2 - sx) + 2 * t * (ex - W / 2)) * 180) / Math.PI;
  return (
    <svg viewBox={`0 0 ${W} 244`} className="w-full" role="img" aria-label={`${pass.peakDir}쪽을 바라본 하늘. ${pass.startDir}쪽에서 나타나 ${pass.endDir}쪽으로 사라지고, 가장 높을 때 주먹 ${n}개 높이예요.`}>
      <defs>
        <linearGradient id="itcSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b1235" />
          <stop offset="0.7" stopColor="#24386e" />
          <stop offset="1" stopColor="#5a5f93" />
        </linearGradient>
        <radialGradient id="itcGlow">
          <stop offset="0" stopColor="#fff7c2" stopOpacity="0.95" />
          <stop offset="1" stopColor="#fff7c2" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={W} height="244" rx="18" fill="url(#itcSky)" />
      {STARS.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.s} fill="#fff" opacity={s.s > 1 ? 0.95 : 0.55} />
      ))}
      {/* 길: 넓게 빛나는 띠 + 점선 + 방향 화살 */}
      <path d={`M${sx} ${HZ} Q ${W / 2} ${cy} ${ex} ${HZ}`} fill="none" stroke="#ffd166" strokeWidth="10" opacity="0.18" />
      <path d={`M${sx} ${HZ} Q ${W / 2} ${cy} ${ex} ${HZ}`} fill="none" stroke="#ffd166" strokeWidth="2.6" strokeDasharray="7 6" strokeLinecap="round" />
      {/* 우주 집 */}
      <g transform={`translate(${W / 2} ${py})`}>
        <circle r="18" fill="url(#itcGlow)" />
        <rect x="-15" y="-4" width="10" height="8" fill="#8fb4ff" stroke="#0b1235" strokeWidth="1" />
        <rect x="5" y="-4" width="10" height="8" fill="#8fb4ff" stroke="#0b1235" strokeWidth="1" />
        <rect x="-5" y="-2" width="10" height="4" fill="#e8edf7" />
        <circle r="3" fill="#ffe08a" stroke="#0b1235" strokeWidth="1" />
      </g>
      {/* 땅: 오름 · 집 불빛 */}
      <path d={`M0 ${HZ} Q 40 ${HZ - 16} 80 ${HZ - 4} T 170 ${HZ - 8} Q 230 ${HZ - 30} 280 ${HZ - 6} T ${W} ${HZ - 10} V244 H0Z`} fill="#16223f" />
      {[30, 62, 250, 300, 330].map((x, i) => (
        <g key={x}>
          <rect x={x} y={HZ + 8 - (i % 2) * 6} width="16" height="14" fill="#0f182e" />
          <rect x={x + 5} y={HZ + 12 - (i % 2) * 6} width="5" height="5" fill="#ffd27a" />
        </g>
      ))}
      <path d="M-7 -6 L5 0 L-7 6Z" fill="#ffd166" transform={`translate(${ax} ${ay}) rotate(${ang})`} />
      {/* 높이 재기: 주먹을 실제 비율로 쌓아요 */}
      {Array.from({ length: n }, (_, i) => (
        <Fist key={i} x={fistX} y={HZ - i * (SKY / 9)} />
      ))}
      <line x1={fistX + 14} y1={HZ} x2={fistX + 14} y2={py} stroke="#fff" strokeOpacity="0.5" strokeDasharray="2 3" />
      <text x={fistX + 20} y={(HZ + py) / 2} fontSize="12" fontWeight="bold" fill="#fff">주먹 {n}개</text>
      {/* 나타나는 곳 · 사라지는 곳 깃발 */}
      {[
        { x: sx, t: `${pass.startDir}에서 나타나요`, c: "#5fa85a" },
        { x: ex, t: `${pass.endDir}로 사라져요`, c: "#e07a2c" },
      ].map((f) => {
        const left = f.x < W / 2;
        return (
          <g key={f.t} transform={`translate(${Math.max(14, Math.min(W - 14, f.x))} ${HZ})`}>
            <circle r="6" fill={f.c} stroke="#fff" strokeWidth="2" />
            <rect x={left ? -6 : -112} y="10" width="118" height="22" rx="11" fill="#fff" />
            <text x={left ? 53 : -53} y="25" textAnchor="middle" fontSize="11.5" fontWeight="bold" fill={f.c}>{f.t}</text>
          </g>
        );
      })}
      <text x={W / 2} y="236" textAnchor="middle" fontSize="10" fill="#cfd6ff">↑ {pass.peakDir}쪽 하늘을 바라본 모습</text>
    </svg>
  );
}

export default function IssTonightCard({ pass, clock, cloudy = false, family = false }: { pass: Pass | null; clock: Date; cloudy?: boolean; family?: boolean }) {
  if (!pass) {
    return (
      <div className="flex items-center gap-3 rounded-card border border-line bg-surface p-4">
        <Mascot size={56} mood="think" spin={false} />
        <div>
          <h2 className="font-bold">오늘 밤 우주 집 보기</h2>
          <p className="pt-1 text-sm text-muted">앞으로 이틀 동안은 어두운 하늘에 높이 지나가는 때가 없어요. 낮에 지나가는 우주 집은 하늘이 밝아서 안 보여요.</p>
        </div>
      </div>
    );
  }
  const n = fists(pass.maxElevation);
  const mins = Math.round((pass.start.getTime() - clock.getTime()) / 60000);
  const until = mins <= 0 ? "지금!" : mins < 60 ? `${mins}분 뒤` : `${Math.floor(mins / 60)}시간 ${mins % 60}분 뒤`;
  const tile = "grid content-start gap-1 rounded-2xl border-2 p-3 text-center";
  return (
    <article className="grid gap-3 overflow-hidden rounded-card border-2 border-space/40 bg-surface p-3 print:break-inside-avoid print:border-ink sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <h2 className="text-lg font-bold">{family ? "가족과 함께 창밖 보기" : "오늘 밤 우주 집 보기"}</h2>
        {!family && <span className="rounded-pill bg-space px-3 py-1 text-sm font-bold text-white">{until}</span>}
      </div>

      <div className="relative">
        <SkyScene pass={pass} n={n} />
        <div className="absolute left-2 top-2 print:hidden">
          <Mascot size={52} mood="wow" spin={false} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className={`${tile} border-space/30 bg-space/5`}>
          <Clock className="mx-auto text-space" size={22} aria-hidden="true" />
          <span className="text-xs text-muted">언제?</span>
          <b className="text-sm leading-tight">{kstDay(pass.start)}</b>
          <b className="text-base leading-tight text-space sm:text-lg">{friendlyTime(pass.start)}</b>
          <span className="text-xs">약 {pass.visibleMinutes}분 동안</span>
        </div>
        <div className={`${tile} border-[#5fa85a]/40 bg-[#5fa85a]/5`}>
          <Compass className="mx-auto text-[#3f8a3a]" size={22} aria-hidden="true" />
          <span className="text-xs text-muted">어디를 봐요?</span>
          <b className="text-xl leading-tight text-[#3f8a3a]">{pass.startDir}</b>
          <span className="text-xs">쪽에서 → {pass.endDir}쪽으로</span>
        </div>
        <div className={`${tile} border-energy/40 bg-energy/5`}>
          <svg viewBox="-12 -18 24 20" className="mx-auto h-[22px] w-[26px]" aria-hidden="true">
            <Fist x={0} y={0} />
          </svg>
          <span className="text-xs text-muted">얼마나 높이?</span>
          <b className="text-xl leading-tight text-energy">주먹 {n}개</b>
          <span className="text-xs">팔 뻗고 땅부터 쌓기</span>
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-2xl bg-mist p-3">
        <Mascot size={40} mood="hi" spin={false} className="shrink-0 print:hidden" />
        <p className="text-sm leading-relaxed">
          <b>이렇게 찾아요!</b> 깜빡이지 않는 밝은 별이 비행기보다 빠르게, 소리 없이 하늘을 가로지르면 우주 집이에요.
          {cloudy && <span className="block pt-1 text-energy">지금 하늘이 흐려서 구름에 가릴 수도 있어요.</span>}
        </p>
      </div>

      {family && (
        <ol className="grid gap-2 rounded-2xl border-2 border-dashed border-line p-3 text-base">
          {[
            "5분 전에 어른과 함께 창가나 마당으로 나가요.",
            `${pass.startDir}쪽 하늘을 보며 기다려요.`,
            "보았으면 시각을 적어요:  ____시 ____분",
            "우주 집이 지나간 길을 그려 봐요.",
          ].map((t, i) => (
            <li key={t} className="flex items-start gap-2">
              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded border-2 border-ink text-[10px] font-bold">{i + 1}</span>
              {t}
            </li>
          ))}
          <li className="mt-1 h-24 rounded-xl border border-line" aria-label="그림 그리는 칸" />
        </ol>
      )}
    </article>
  );
}
