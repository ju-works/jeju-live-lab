// 수직 사다리 카드: 우주 → 하늘 → 한라산 → 제주시 → 바다. 층마다 지금 값, 출처, 관측 시각.
// 받지 못한 층은 값을 지어내지 않고 "지금은 받지 못했어요" 로 보여 줍니다.
import { kmLabel, num, observedLabel, tideTrendLabel } from "@/lib/format";
import type { JejuNow } from "@/lib/now";
import { bearingDeg, compassName, distanceKm, issAboveJeju, JEJU } from "@/lib/scene";

type Row = { label: string; value: string };

function Layer({ tone, title, height, rows, source, at }: { tone: string; title: string; height: string; rows: Row[] | null; source?: string; at?: string }) {
  return (
    <section className="grid gap-1 border-l-4 py-2 pl-3" style={{ borderColor: tone }}>
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-bold">{title}</h3>
        <span className="font-mono text-xs text-muted">{height}</span>
      </div>
      {rows ? (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm">
          {rows.map((row) => (
            <div key={row.label} className="contents">
              <dt className="text-muted">{row.label}</dt>
              <dd className="font-mono tabular-nums">{row.value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="text-sm text-muted">지금은 이 데이터를 받지 못했어요.</p>
      )}
      {rows && source && (
        <p className="text-xs text-muted">
          {source} {at && `· ${at}`}
        </p>
      )}
    </section>
  );
}

export default function LadderPanel({ data }: { data: JejuNow }) {
  const { sea, coast, hallasan, sky, space } = data.layers;
  const iss = space?.iss;
  const issRows: Row[] | null = iss
    ? [
        { label: "높이", value: `약 ${Math.round(iss.altitude_km)} km` },
        { label: "빠르기", value: `시속 약 ${Math.round(iss.velocity_kmh).toLocaleString()} km` },
        issAboveJeju(iss)
          ? { label: "지금", value: `제주 하늘 위! (${compassName(bearingDeg(JEJU, { lat: iss.lat, lng: iss.lon }))}쪽)` }
          : { label: "제주에서", value: `${kmLabel(distanceKm(JEJU, { lat: iss.lat, lng: iss.lon }))} 떨어져 있어요` },
      ]
    : null;

  return (
    <div className="grid gap-3 md:grid-cols-2">
      <Layer tone="var(--color-space)" title="🛰️ 우주 · 우주 집(ISS)" height="400km" rows={issRows} source={space?.source} at={observedLabel(iss?.observed_at)} />
      <Layer
        tone="var(--color-space)"
        title="🌌 하늘"
        height=""
        rows={sky ? [
          { label: "해 뜸 · 해 짐", value: `${sky.sunrise ?? "—"} · ${sky.sunset ?? "—"}` },
          { label: "달 나이", value: num(sky.moon_age, "일") },
          { label: "달 뜸 · 달 짐", value: `${sky.moonrise ?? "안 뜸"} · ${sky.moonset ?? "안 짐"}` },
        ] : null}
        source={sky?.source}
      />
      <Layer
        tone="var(--color-land)"
        title="⛰️ 한라산 정상 부근"
        height="1,947m"
        rows={hallasan ? [
          { label: "기온", value: num(hallasan.temp, "℃") },
          { label: "바람", value: num(hallasan.wind, " m/s") },
          { label: "하늘", value: hallasan.pty_label === "없음" ? "비·눈 없음" : (hallasan.pty_label ?? "—") },
        ] : null}
        source={hallasan ? `${hallasan.source} (정상 부근 5km 칸의 값)` : undefined}
        at={observedLabel(hallasan?.observed_at)}
      />
      <Layer
        tone="var(--color-energy)"
        title="🏙️ 제주시"
        height="약 0~100m"
        rows={coast ? [
          { label: "기온", value: num(coast.temp, "℃") },
          { label: "바람", value: num(coast.wind, " m/s") },
          { label: "비·눈", value: coast.pty_label === "없음" ? "없음" : (coast.pty_label ?? "—") },
          { label: "하늘 상태", value: coast.sky_label ?? "—" },
          ...(coast.sky_next && coast.sky_next.length > 1
            ? [{ label: "앞으로", value: coast.sky_next.slice(1, 4).map((s) => `${s.time} ${s.sky_label ?? "—"}`).join(" · ") }]
            : []),
        ] : null}
        source={coast ? `${coast.source} (하늘 상태는 초단기예보)` : undefined}
        at={observedLabel(coast?.observed_at)}
      />
      <Layer
        tone="var(--color-sea)"
        title={`🌊 바다 · ${sea?.station ?? "제주"}항`}
        height="0m"
        rows={sea ? [
          { label: "물 높이(조위)", value: num(sea.tide_cm, " cm", 0) },
          { label: "지금", value: tideTrendLabel(sea.tide_trend) },
          { label: "수온", value: num(sea.water_temp, "℃") },
        ] : null}
        source={sea?.source}
        at={observedLabel(sea?.tide_observed_at)}
      />
    </div>
  );
}
