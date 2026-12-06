// 노인성 보기 카드: 서귀포 남쪽 바다 위 낮은 하늘(방향 140~220도, 높이 0~8도)에 오늘 밤 노인성 길을 그려요.
import Link from "next/link";
import { useMemo } from "react";
import { canopusNight, maxAltitude, SEOGWIPO } from "@/lib/canopus";
import { kstClock } from "@/lib/passes";
import { compassName } from "@/lib/scene";
import { Chip, Panel, SectionHead, Source, SpeechTip, TabCard } from "@/components/ui/Kit";

const W = 300;
const H = 110;
const SEA = 82; // 수평선 y
const x = (az: number) => ((az - 140) / 80) * W;
const y = (el: number) => SEA - (el / 8) * (SEA - 10);

export default function CanopusCard({ clock }: { clock: Date }) {
  const hour = Math.floor(clock.getTime() / 3600000);
  const night = useMemo(() => canopusNight(new Date(hour * 3600000)), [hour]);
  const { track, best } = night;
  return (
    <Panel>
      <SectionHead title="노인성(카노푸스)" sub="제주에서 만나는 특별한 별" right={<Chip tone="energy">남쪽 하늘</Chip>} />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <img src="/jeju/canopus.svg" alt="" className="col-span-2 aspect-square w-full rounded-[20px] object-contain sm:col-span-1" />
        <TabCard tab="서귀포" tone="energy" featured={false}>
          <b className="text-xl text-energy">약 {maxAltitude(SEOGWIPO.lat).toFixed(0)}도</b>
          <span className="text-xs">가장 높이 떠도 주먹 반쯤</span>
        </TabCard>
        <TabCard tab="서울" tone="space">
          <b className="text-xl text-space">못 봐요</b>
          <span className="text-xs">수평선 위로 못 올라와요</span>
        </TabCard>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-xl" role="img" aria-label={best ? `노인성은 ${kstClock(best.at)}쯤 ${compassName(best.azimuth)}쪽 수평선 위 ${best.elevation.toFixed(1)}도` : "앞으로 24시간 동안 어두운 하늘에서 노인성이 뜨지 않아요"}>
        <defs>
          <linearGradient id="cnSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0b1026" />
            <stop offset="1" stopColor="#2b3d7a" />
          </linearGradient>
        </defs>
        <rect width={W} height={SEA} fill="url(#cnSky)" />
        <rect y={SEA} width={W} height={H - SEA} fill="#1f5f8a" />
        {[2, 4, 6].map((e) => (
          <g key={e}>
            <line x1="0" x2={W} y1={y(e)} y2={y(e)} stroke="#ffffff1c" strokeDasharray="3 4" />
            <text x="4" y={y(e) - 2} fontSize="8" fill="#ffffff88">{e}도</text>
          </g>
        ))}
        {[160, 180, 200].map((az) => (
          <text key={az} x={x(az)} y={H - 6} textAnchor="middle" fontSize="9" fill="#e8f4ff" fontWeight="bold">{compassName(az)}</text>
        ))}
        {track.length > 1 && <polyline points={track.map((p) => `${x(p.azimuth).toFixed(1)},${y(p.elevation).toFixed(1)}`).join(" ")} fill="none" stroke="#ffd166" strokeWidth="2" strokeDasharray="4 4" />}
        {best && (
          <g transform={`translate(${x(best.azimuth)} ${y(best.elevation)})`}>
            <circle r="9" fill="#ffb38a" opacity="0.35" />
            <path d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6Z" fill="#ffe7c2" />
            <text y="-10" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#fff">노인성 {kstClock(best.at)}</text>
          </g>
        )}
      </svg>
      <SpeechTip mood={best ? "wow" : "think"}>
        {best
          ? `앞으로 24시간 중 ${kstClock(track[0].at)} ~ ${kstClock(track[track.length - 1].at)}에 서귀포 남쪽 수평선 바로 위에 있어요. 수평선 근처 공기 때문에 붉게 보이고 흐리면 안 보여요.`
          : "앞으로 24시간 동안은 노인성이 낮 하늘에 떠 있어서 볼 수 없어요. 겨울~이른 봄 밤에 잘 보여요."}{" "}
        제주시 하늘 지도에서는 한라산 뒤에 숨어 있어요.
      </SpeechTip>
      <Source>
        계산: 별 좌표(SIMBAD)와 지구 자전으로 계산, 대기 굴절은 뺐어요 · 해가 -12도 아래일 때만 ·{" "}
        <Link href="/jeju/canopus" className="font-bold underline">
          도감: 제주에서만 보이는 별, 노인성 →
        </Link>
      </Source>
    </Panel>
  );
}
