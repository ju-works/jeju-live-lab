"use client";

// 3D 제주 아래 조작판: 데이터 겹 고르기 + 오늘 하루 시간 이동(막대 · 재생). 값의 출처를 함께 보여 줍니다.
import Link from "next/link";
import { useEffect, useState } from "react";
import { rainLine, waterFlow } from "@/lib/water";
import type { JejuNow } from "@/lib/now";
import { compassName } from "@/lib/scene";
import { num } from "@/lib/format";
import { PLACES, placeById } from "@/lib/places";
import { northSouth, seaStations, seaTempColor } from "@/lib/seatemp";
import { ENERGY_SOURCE, solarState, turbineState, windPowerRatio } from "@/lib/energy";
import { dayStart, kstHHMM, LAYERS, sceneStateAt, sourceLabel, tempColor, type LayerId } from "@/lib/timeline";
import { fetchSatellite } from "@/lib/api";
import { moonPath } from "@/lib/moonweek";
import SunCalc from "suncalc";
import type { Engine } from "@/lib/zones";
import { RotateCcw } from "lucide-react";

const STEP = 15; // 분
const FEATURED_PLACE_IDS = ["hallasan", "seongsan", "haenyeo", "gotjawal"];
const activeLayerClass = (id: string) => ({ base: "bg-[#f0edff]", wind: "bg-[#e7f8fb]", temp: "bg-[#fff3e8]", seatemp: "bg-[#e8f7fb]", energy: "bg-[#fff0e5]", water: "bg-[#e7f8fb]" }[id] ?? "bg-[#f0edff]");

export type Pick = { meters: number; temp: number | null } | null;
type DataChoice = LayerId | "space" | "satellite";

type Props = {
  data: JejuNow | null;
  layer: LayerId;
  onLayer: (l: LayerId) => void;
  minutes: number | null; // 그날 0시부터 몇 분. null 이면 지금
  onMinutes: (m: number | null) => void;
  playing: boolean;
  onPlaying: (p: boolean) => void;
  pick: Pick;
  place?: string | null;
  onPlace?: (id: string | null) => void;
  onPlaceReset?: () => void;
  engine?: Engine | null;
  section?: "all" | "time" | "places" | "data";
};

/** 막대 값 → 장면 시각. */
export function timeOf(data: JejuNow | null, minutes: number | null): Date | null {
  return data == null || minutes == null ? null : new Date(dayStart(data).getTime() + minutes * 60000);
}

export default function SceneControls({ data, layer, onLayer, minutes, onMinutes, playing, onPlaying, pick, place = null, onPlace, onPlaceReset, engine = null, section = "all" }: Props) {
  const [dataChoice, setDataChoiceState] = useState<DataChoice | null>(null);
  const [satelliteMeta, setSatelliteMeta] = useState<{ observedAt: string | null; channel: string | null } | null>(null);
  const [satelliteError, setSatelliteError] = useState<string | null>(null);
  const [showAllPlaces, setShowAllPlaces] = useState(false);
  const setDataChoice = (next: DataChoice | null) => {
    // 우주·위성은 UI 선택과 지도 레이어를 분리하되, 지도에는 기본 지형만 남깁니다.
    if (next === "space" || next === "satellite") onLayer("base");
    setDataChoiceState(next);
  };
  const chooseLayer = (next: LayerId) => {
    // 8개 항목을 하나의 선택 키로 유지하고, 지도 레이어도 함께 전환합니다.
    setDataChoice(null);
    onLayer(next);
  };
  const activeData = dataChoice ?? layer;
  useEffect(() => {
    // Field buttons intentionally synchronize the data detail panel.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (engine === "space") setDataChoice("space");
    else if (engine === "energy" || engine === "bio") setDataChoice(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine]);
  useEffect(() => {
    if (dataChoice !== "satellite") return;
    const controller = new AbortController();
    fetchSatellite(controller.signal)
      .then((v) => { setSatelliteError(null); setSatelliteMeta({ observedAt: v.observedAt, channel: v.channel }); })
      .catch((e: unknown) => { if (!controller.signal.aborted) setSatelliteError(e instanceof Error ? e.message : "위성 자료를 불러오지 못했어요."); });
    return () => controller.abort();
  }, [dataChoice]);
  // 재생: 0.25초마다 15분씩(하루를 약 24초에). 끝나면 멈춤.
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      const next = (minutes ?? 0) + STEP;
      if (next >= 24 * 60) {
        onPlaying(false);
        onMinutes(24 * 60 - STEP);
      } else onMinutes(next);
    }, 250);
    return () => clearInterval(timer);
  }, [playing, minutes, onMinutes, onPlaying]);

  if (!data) {
    return (
      <div className="grid gap-2 rounded-card border border-line bg-surface p-3 text-sm">
        {onPlace && (section === "all" || section === "places") && <>
          <div className="flex items-center justify-between"><b>장소로 날아가기</b><button type="button" onClick={onPlaceReset} className="rounded-pill border border-line px-3 py-1 text-xs">이전 시점</button></div>
          <p className="text-xs text-muted">탐구하고 싶은 장소를 선택해 보세요.</p>
          <div className="grid grid-cols-2 gap-2">{FEATURED_PLACE_IDS.map((id) => placeById(id)).filter((p): p is NonNullable<typeof p> => Boolean(p)).map((p) => <button key={p.id} type="button" onClick={() => onPlace(place === p.id ? null : p.id)} className="rounded-xl border border-line px-3 py-3 text-left"><b className="block">{p.name}</b><span className="text-xs text-muted">{p.feature}</span></button>)}</div>
          <button type="button" onClick={() => setShowAllPlaces(true)} className="rounded-pill border border-line px-3 py-1 text-xs">전체보기</button>
          {showAllPlaces && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"><div className="max-h-[80vh] w-full max-w-lg overflow-y-auto rounded-card border border-line bg-surface p-4"><div className="mb-3 flex justify-between"><b>전체 장소 보기</b><button type="button" onClick={() => setShowAllPlaces(false)} className="rounded-pill border border-line px-3 py-1 text-xs">닫기</button></div><div className="grid grid-cols-2 gap-2">{PLACES.map((p) => <button key={p.id} type="button" onClick={() => { onPlace(p.id); setShowAllPlaces(false); }} className="rounded-xl border border-line p-3 text-left"><b className="block">{p.name}</b><span className="text-xs text-muted">{p.feature}</span></button>)}</div></div></div>}
        </>}
        {(section === "all" || section === "data") && <><div className="grid gap-1"><b>제주 데이터 탐구</b><p className="text-xs text-muted">데이터를 불러오는 중이에요.</p></div><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{LAYERS.map((l) => <button key={l.id} type="button" onClick={() => onLayer(l.id)} className="grid min-h-[76px] place-items-center gap-1 rounded-xl border border-line bg-white px-2 py-2 text-center"><span aria-hidden="true" className="text-xl leading-none">{l.emoji}</span><span className="whitespace-nowrap text-xs">{l.label}</span></button>)}<button type="button" onClick={() => setDataChoice("space")} className="grid min-h-[76px] place-items-center gap-1 rounded-xl border border-line bg-white px-2 py-2 text-center text-xs"><span className="text-xl">🌙</span><span>우주 관측</span></button><button type="button" onClick={() => setDataChoice("satellite")} className="grid min-h-[76px] place-items-center gap-1 rounded-xl border border-line bg-white px-2 py-2 text-center text-xs"><span className="text-xl">🛰️</span><span>위성 관측</span></button></div><p className="rounded-xl border border-line bg-white p-3 text-xs text-muted">선택한 데이터의 상세 내용은 자료를 받으면 표시됩니다.</p></>}
        {(section === "all" || section === "time") && <><div className="flex flex-wrap gap-2"><button type="button" disabled className="rounded-pill border border-line px-3 py-1">▶ 하루 재생</button><button type="button" disabled className="rounded-pill border border-line px-3 py-1">지금</button></div><p className="text-xs text-muted">시간 자료를 불러오는 중이에요.</p><input type="range" min="0" max="1425" disabled className="accent-[#ff8a3d]" /><div className="grid grid-cols-4 gap-1.5">{["아침 6시", "낮 12시", "저녁 18시", "밤 21시"].map((label) => <button key={label} type="button" disabled className="rounded-pill border border-line px-2 py-1 text-xs">{label}</button>)}</div></>}
      </div>
    );
  }

  const at = timeOf(data, minutes);
  const astroAt = at ?? new Date(data.updated_at);
  const sunAltitude = (SunCalc.getPosition(astroAt, 33.5, 126.53).altitude * 180) / Math.PI;
  const moonPhase = SunCalc.getMoonIllumination(astroAt).phase;
  const st = sceneStateAt(data, at);
  const coastT = data.layers.coast?.temp ?? null;
  const hallT = data.layers.hallasan?.temp ?? null;

  return (
    <div className="grid gap-2 rounded-card border border-line bg-surface p-3 text-sm">
      {onPlace && (section === "all" || section === "places") && <>
        <div className="grid gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold">장소로 날아가기</span>
            <div className="flex items-center gap-1.5"><button type="button" onClick={onPlaceReset} className="group rounded-full border border-line p-2 text-muted hover:bg-mist hover:text-ink" aria-label="이전 시점으로 돌아가기" title="이전 시점으로 돌아가기"><RotateCcw aria-hidden="true" className="h-4 w-4 transition-transform group-hover:-rotate-45" /></button><button type="button" onClick={() => setShowAllPlaces(true)} className="rounded-pill border border-line px-3 py-1 text-xs">전체보기</button></div>
          </div>
          <p className="text-xs font-normal text-muted">탐구하고 싶은 장소를 선택해 보세요.</p>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="장소로 날아가기">
            {FEATURED_PLACE_IDS.map((id) => placeById(id)).filter((p): p is NonNullable<typeof p> => Boolean(p)).map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={place === p.id}
                onClick={() => { const same = place === p.id; onPlace(same ? null : p.id); if (same) onPlaceReset?.(); }}
                className={`rounded-xl border px-3 py-3 text-left ${place === p.id ? "border-[#ff8a3d] text-[#c0531a]" : "border-line hover:bg-mist"}`}
              >
                <b className="block">{p.name}</b><span className="block text-xs text-muted">{p.feature}</span>
              </button>
            ))}
          </div>
          {placeById(place) && (
            <div role="status" className="rounded-xl bg-mist px-3 py-2">
              <b>{placeById(place)!.name}</b> · 지금 {placeById(place)!.fact(data)}
              {placeById(place)!.chapter && (
                <a href={`/jeju/${placeById(place)!.chapter}`} className="ml-2 font-bold underline">
                  도감에서 보기 →
                </a>
              )}
              <button type="button" onClick={onPlaceReset} className="ml-2 rounded-pill border border-line bg-white px-2 py-0.5 text-xs">닫기</button>
            </div>
          )}
        </div>
        {showAllPlaces && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" role="dialog" aria-modal="true" aria-label="전체 장소">
          <div className="max-h-[80vh] w-full max-w-lg overflow-y-auto rounded-card border border-line bg-surface p-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between"><b>전체 장소 보기</b><button type="button" onClick={() => setShowAllPlaces(false)} className="rounded-pill border border-line px-3 py-1 text-xs">닫기</button></div>
            <div className="grid grid-cols-2 gap-2">{PLACES.map((p) => <button key={p.id} type="button" onClick={() => { const same = place === p.id; onPlace(same ? null : p.id); if (same) onPlaceReset?.(); setShowAllPlaces(false); }} className={`rounded-xl border p-3 text-left ${place === p.id ? "border-[#ff8a3d] text-[#c0531a]" : "border-line"}`}><b className="block">{p.name}</b><span className="text-xs text-muted">{p.feature}</span></button>)}</div>
          </div>
        </div>}
      </>}
      {(section === "all" || section === "data") && <div className="grid gap-2 rounded-2xl border border-line bg-surface p-3">
      <div className="grid gap-1"><b>{section === "data" ? "제주 데이터 탐구" : "데이터 겹"}</b><p className="text-xs text-muted">풍차·바다·구름·해와 달이 지금 데이터로 움직여요.</p></div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="데이터 겹 고르기">
        {LAYERS.map((l) => (
          <button
            key={l.id}
            type="button"
            aria-pressed={activeData === l.id}
            onClick={() => chooseLayer(l.id)}
            className={`grid min-h-[76px] place-items-center gap-1 rounded-xl border bg-white px-2 py-2 text-center ${activeData === l.id ? `border-[#3b4296] font-bold text-[#3b4296] ${activeLayerClass(l.id)}` : "border-line hover:bg-mist"}`}
          >
            <span aria-hidden="true" className="text-xl leading-none">{l.emoji}</span><span className="whitespace-nowrap text-xs">{l.label}</span>
          </button>
        ))}
        <button type="button" aria-pressed={dataChoice === "space"} onClick={() => setDataChoice("space")} className={`grid min-h-[76px] place-items-center gap-1 rounded-xl border bg-white px-2 py-2 text-center text-xs ${dataChoice === "space" ? "border-[#3b4296] font-bold text-[#3b4296] bg-[#f0edff]" : "border-line hover:bg-mist"}`}><span aria-hidden="true" className="text-xl leading-none">🌙</span><span className="whitespace-nowrap">우주 관측</span></button>
        <button type="button" aria-pressed={dataChoice === "satellite"} onClick={() => setDataChoice("satellite")} className={`grid min-h-[76px] place-items-center gap-1 rounded-xl border bg-white px-2 py-2 text-center text-xs ${dataChoice === "satellite" ? "border-[#3b4296] font-bold text-[#3b4296] bg-[#f0edff]" : "border-line hover:bg-mist"}`}><span aria-hidden="true" className="text-xl leading-none">🛰️</span><span className="whitespace-nowrap">위성 관측</span></button>
      </div>
      {dataChoice === "space" && <SpaceObservationPanel at={astroAt} sunAltitude={sunAltitude} moonPhase={moonPhase} links={[["우주 연구소 탐구하기", "/labs/space"], ["우주 집 잡기", "/play/iss"], ["하늘 지도 살펴보기", "/play/stars"]]} />}
      {dataChoice === "satellite" && <SatelliteObservationPanel meta={satelliteMeta} error={satelliteError} />}
      {activeData === "base" && <ExplorationPanelV2 title="🌴 기본" body="제주 장면과 현재 바다·하늘을 함께 살펴봐요." links={[]} />}
      {!dataChoice && layer === "wind" && <ExplorationPanelV2 title="🌬️ 바람" body="풍속과 풍향에 따라 풍차가 움직이는 모습을 살펴봐요." items={[[<WindFlowIcon key="wind" wind={st.wind} />, "풍속", num(st.wind, " m/s")], [<WindCompassIcon key="dir" deg={data.layers.coast?.wind_dir ?? null} />, "풍향", data.layers.coast?.wind_dir != null ? `${compassName(data.layers.coast.wind_dir)} (${data.layers.coast.wind_dir}°)` : "자료 없음"]]} links={[["에너지 연구소 탐구하기", "/labs/energy"], ["풍력 발전 살펴보기", "/jeju/offshore-wind"]]} />}
      {!dataChoice && layer === "temp" && (
        <div className="grid gap-1 text-xs">
          {coastT != null && hallT != null ? (
            <>
              <div className="flex items-center gap-2">
                <span>{num(hallT, "℃")} 한라산</span>
                <span
                  className="h-3 flex-1 rounded-pill"
                  aria-hidden="true"
                  style={{ background: `linear-gradient(to right, ${[hallT, (hallT + coastT) / 2, coastT].map((t) => `rgb(${tempColor(t).map((c) => Math.round(c * 255)).join(",")})`).join(",")})` }}
                />
                <span>제주시 {num(coastT, "℃")}</span>
              </div>
              <p role="status" className="text-muted">
                {pick ? `👆 누른 곳: 높이 약 ${Math.round(pick.meters).toLocaleString("ko-KR")}m · 어림 기온 ${num(pick.temp, "℃")}` : "👆 3D 땅을 눌러 보세요."} 기온은 지금 관측값이에요(시간 이동과 상관없음).
              </p>
            </>
          ) : (
            <p className="text-muted">제주시나 한라산 기온을 받지 못해서 칠하지 않았어요.</p>
          )}
        </div>
      )}
      {!dataChoice && layer === "temp" && <RelatedLinks links={[["한라산 살펴보기", "/jeju/korean-fir"], ["바이오 연구소 탐구하기", "/labs/bio"]]} />}
      {!dataChoice && layer === "seatemp" && <SeaTempPanel data={data} />}
      {!dataChoice && layer === "seatemp" && <RelatedLinks links={[["바다·한라산 연구소 탐구하기", "/labs/earth"]]} />}
      {!dataChoice && layer === "energy" && <EnergyPanel wind={st.wind} windSrc={sourceLabel(st.wind_src)} at={st.at} />}
      {!dataChoice && layer === "energy" && <RelatedLinks links={[["에너지 연구소 탐구하기", "/labs/energy"], ["태양 에너지 살펴보기", "/jeju/solar-island"]]} />}
      {!dataChoice && layer === "water" && <WaterPanel data={data} />}
      {!dataChoice && layer === "water" && <RelatedLinks links={[["바다·한라산 연구소 탐구하기", "/labs/earth"], ["용천수 살펴보기", "/jeju/spring-water"]]} />}
      {!dataChoice && layer === "wind" && st.wind == null && <p className="text-xs">이 시각에는 바람 자료가 없어서 화살표를 띄우지 않았어요.</p>}

      </div>}
      {(section === "all" || section === "time") && <>
      <div className="mt-1 flex flex-wrap items-center justify-start gap-2">
        {section !== "time" && <span className="font-bold">시간 이동</span>}
        <button type="button" onClick={() => onPlaying(!playing)} className="rounded-pill border border-line px-3 py-1 hover:bg-mist" aria-label={playing ? "멈추기" : "오늘 하루 재생"}>
          {playing ? "⏸ 멈추기" : "▶ 하루 재생"}
        </button>
        <button
          type="button"
          onClick={() => {
            onPlaying(false);
            onMinutes(null);
          }}
          aria-pressed={minutes == null}
          className={`rounded-pill border px-3 py-1 ${minutes == null ? "border-ink bg-ink text-white" : "border-line hover:bg-mist"}`}
        >
          지금
        </button>
      </div>
      <div className="flex items-center gap-2 text-xs text-muted">
        <span>{data.updated_at.slice(0, 10)} · KST</span>
        {at && <span className="font-mono text-base text-ink">{kstHHMM(at)}</span>}
      </div>
      <label className="grid gap-1">
        <span className="sr-only">시각 고르기 (오늘 0시 ~ 24시)</span>
        <input
          type="range"
          min={0}
          max={24 * 60 - STEP}
          step={STEP}
          value={minutes ?? 12 * 60}
          onChange={(e) => {
            onPlaying(false);
            onMinutes(Number(e.target.value));
          }}
          className={`accent-[#ff8a3d] ${minutes == null ? "opacity-50" : ""}`}
        />
        <span className="flex justify-between font-mono text-[11px] text-muted" aria-hidden="true">
          <span>0시</span>
          <span>6시</span>
          <span>12시</span>
          <span>18시</span>
          <span>24시</span>
        </span>
      </label>
      <div className="grid grid-cols-4 gap-1.5">
        {[ ["🌅 아침 6시", 360], ["☀️ 낮 12시", 720], ["🌇 저녁 18시", 1080], ["🌙 밤 21시", 1260] ].map(([label, value]) => <button key={label} type="button" onClick={() => { onPlaying(false); onMinutes(Number(value)); }} className={`rounded-pill border px-2 py-1 text-xs ${minutes === Number(value) ? "border-[#ff8a3d] bg-[#fff0e5] text-[#c0531a]" : "border-line bg-white hover:bg-mist"}`}>{label}</button>)}
      </div>
      <ul className="flex flex-wrap items-start gap-x-4 gap-y-1 text-xs text-muted [&>li]:whitespace-nowrap">
        <li>☀️🌙 해·달 자리: 그 시각으로 계산</li>
        <li>🌊 물 높이 {num(st.tide_cm, " cm", 0)} · {sourceLabel(st.tide_src)}</li>
        <li>
          🌀 바람 {num(st.wind, " m/s")} · ☁️ 구름 {st.sky_code != null ? (st.sky_code === 1 ? "맑음" : st.sky_code === 3 ? "구름많음" : "흐림") : "—"} · {sourceLabel(st.wind_src)}
        </li>
      </ul>
      <p className="text-xs text-[#806b5d]">시간 이동 중에는 관측·예보·예측 자료가 있는 항목만 반영해요. 자료가 없는 시각에는 풍차를 멈추고 구름을 표시하지 않아요. 자료가 없는 경우 임의로 표현하지 않아요.</p>
      </>}
    </div>
  );
}

function ExplorationPanel({ title, body, links }: { title: string; body: string; links: [string, string][] }) {
  return <div className="grid gap-2 rounded-xl border border-line bg-white p-3 text-xs"><b>{title}</b><p>{body}</p><p className="text-muted">데이터 출처·관측 시각·자료 상태는 기존 지원 범위에서 표시됩니다.</p><div className="grid gap-2 border-t border-line pt-2"><b>더 탐구해 볼까요?</b>{links.map(([label, href]) => <Link key={href} href={href} className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-[#3b4296]">{label}<span aria-hidden="true">→</span></Link>)}</div></div>;
}

/** 바다 수온 겹 설명: 네 곳 색 막대 + 북·남 평균(관측만, 이유는 묻기만). */
function SeaTempPanel({ data }: { data: JejuNow }) {
  const list = seaStations(data);
  const temps = list.map((s) => s.water_temp).filter((t): t is number => t != null);
  if (!temps.length) return <p className="text-xs text-muted">바다 수온을 받지 못해서 칠하지 않았어요.</p>;
  const [lo, hi] = [Math.min(...temps), Math.max(...temps)];
  const ns = northSouth(list);
  const rgb = (t: number) => `rgb(${seaTempColor(t, lo, hi).map((c) => Math.round(c * 255)).join(",")})`;
  return (
    <div className="grid gap-1 text-xs">
      <ul className="grid grid-cols-2 gap-1">
        {list.map((s) => (
          <li key={s.code} className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full" style={{ background: s.water_temp != null ? rgb(s.water_temp) : "#999" }} aria-hidden="true" />
            {s.side === "north" ? "북" : "남"} · {s.name} <b>{s.water_temp != null ? `${s.water_temp.toFixed(1)}℃` : "—"}</b>
          </li>
        ))}
      </ul>
      <p role="status">
        {ns
          ? `북쪽 평균 ${ns.north.toFixed(1)}℃ · 남쪽 평균 ${ns.south.toFixed(1)}℃ → ${ns.diff === 0 ? "거의 같아요" : `남쪽이 ${Math.abs(ns.diff)}℃ ${ns.diff > 0 ? "더 따뜻해요" : "더 차가워요"}`}. 왜 그럴까? 친구와 생각해 봐요.`
          : "북쪽과 남쪽 값이 다 모이지 않아서 비교하지 않았어요."}
      </p>
      <p className="text-muted">출처: 국립해양조사원 실시간 수온 · {list.find((s) => s.observed_at)?.observed_at ?? "—"}{data.demo ? " · 데모(지난 실제 값)" : ""}</p>
    </div>
  );
}

/** 물 겹 설명: 지금 한라산 · 제주시 비만(지하수위는 실시간 공식 자료가 없어 안 씀). */
function WaterPanel({ data }: { data: JejuNow }) {
  const flow = waterFlow(data.layers.hallasan);
  const lines = [rainLine(data.layers.hallasan, "한라산"), rainLine(data.layers.coast, "제주시")].filter(Boolean);
  return (
    <div className="grid gap-1 text-xs">
      <p role="status" className="text-sm">💧 {flow.text}</p>
      {lines.map((l) => (
        <p key={l} className="text-muted">{l}</p>
      ))}
      <p>🤔 비가 많이 와도 제주 냇물은 왜 금방 마를까? 구멍 많은 화산 돌 사이로 <b>스며들어서</b>예요.</p>
      <p>
        <Link href="/play/water" className="font-bold text-[#1f8aa6] underline">
          물방울 여행 놀이 해 보기 →
        </Link>
        {" · "}
        <Link href="/jeju/spring-water" className="font-bold text-[#1f8aa6] underline">
          도감 &quot;땅에서 솟는 물&quot; →
        </Link>
      </p>
      <p className="text-muted">땅속 물 높이는 실시간 공식 자료가 없어서 보여 주지 않아요. 물길 선은 그림으로 나타낸 어림이에요.</p>
    </div>
  );
}

/** 에너지 겹 설명: 지금(또는 시간 이동한 시각) 바람 · 해 높이로만. 발전량은 실시간 공식 자료가 없어 보여 주지 않아요. */
function EnergyPanel({ wind, windSrc, at }: { wind: number | null; windSrc: string; at: Date }) {
  const t = turbineState(wind);
  const sun = solarState(at);
  return (
    <div className="grid gap-1 text-xs">
      <p role="status" className="text-sm">
        {t ? `${t.emoji} 바람 ${num(wind, " m/s")} → ${t.text}` : "🌬️ 이 시각 바람 자료가 없어서 풍차 상태를 말하지 않아요 —"}
        <span className="text-muted"> ({windSrc})</span>
      </p>
      <p className="text-sm">
        ☀️ 해 높이 {sun.elevation.toFixed(0)}° → {sun.text} <span className="text-muted">(계산값, 구름은 빼고)</span>
      </p>
      <p>🤔 예측해 봐요: 바람이 2배 세지면 풍차가 받는 바람의 힘은? → 정답은 약 {windPowerRatio(2)}배! (바람 속도의 세제곱)</p>
      <p>🔋 바람 · 햇빛이 너무 많아 전기가 남는 날엔 풍차를 잠깐 멈추기도 해요(출력 제한). 남는 전기를 어디에 담을까? 배터리 · 수소!</p>
      <p className="text-muted">{ENERGY_SOURCE} 발전량은 실시간 공식 자료가 없어 보여 주지 않아요.</p>
    </div>
  );
}

void ExplorationPanel;

function SpaceObservationPanel({ at, sunAltitude, moonPhase, links }: { at: Date; sunAltitude: number; moonPhase: number; links: [string, string][] }) {
  const moonName = moonPhase < 0.03 || moonPhase > 0.97 ? "삭" : moonPhase < 0.24 ? "초승달" : moonPhase < 0.48 ? "상현달" : moonPhase < 0.53 ? "보름달" : moonPhase < 0.76 ? "하현달" : "그믐달";
  const moonShape = moonPath(moonPhase, 28);
  return <div className="grid gap-3 rounded-xl border border-line bg-white p-4 text-sm">
    <b className="text-lg text-[#3b4296]">🌙 우주 관측</b>
    <p>선택한 날짜와 시각의 제주 하늘을 관찰해 보세요.</p>
    <div className="grid grid-cols-2 gap-2">
      <div className="rounded-xl border border-line p-3 text-center"><SunAltitudeSvg altitude={sunAltitude} /><span className="block">해의 고도</span><b className="block text-lg">{sunAltitude > 0 ? `${Math.round(sunAltitude)}°` : "해가 졌어요"}</b></div>
      <div className="rounded-xl border border-line p-3 text-center"><MoonPhaseSvg moonName={moonName} moonShape={moonShape} /><span className="block">달의 모양</span><b className="block text-lg">{moonName}</b></div>
    </div>
    <p className="text-muted">{formatKst(at)} 기준 · 천문 계산값</p>
    <div className="grid gap-2 border-t border-line pt-3"><b className="text-[#3b4296]">더 탐구해 볼까요?</b>{links.map(([label, href]) => <Link key={href} href={href} className="flex items-center justify-between rounded-lg border border-line px-3 py-3 text-[#3b4296]">{label}<span aria-hidden="true">→</span></Link>)}</div>
  </div>;
}

function formatKst(value: Date) {
  const parts = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(value);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}.${get("month")}.${get("day")} ${get("hour").padStart(2, "0")}:${get("minute")}`;
}

function SatelliteObservationPanel({ meta, error }: { meta: { observedAt: string | null; channel: string | null } | null; error: string | null }) {
  const date = meta?.observedAt ? new Date(meta.observedAt) : null;
  const parts = date && !Number.isNaN(date.getTime()) ? formatKstParts(date) : null;
  return <div className="grid gap-3 rounded-xl border border-line bg-white p-4 text-sm">
    <b className="text-lg text-[#3b4296]">🛰️ 위성 관측</b>
    <p>천리안 2A호의 최신 영상 관측 시각과 수신 상태를 확인해요.</p>
    <div className="grid grid-cols-2 gap-2">
      <div className="grid min-w-0 place-items-center gap-1 rounded-xl border border-line p-3 text-center">
        <SatelliteConceptSvg />
        <span>천리안 2A호</span>
        <span className="text-[11px] text-muted">관측 개념도 · 약 36,000 km</span>
      </div>
      <div className="grid min-w-0 place-items-center gap-1 rounded-xl border border-line p-3 text-center">
        <span className="text-3xl" aria-hidden="true">📡</span>
        <span>최신 영상 관측</span>
        {error ? <span className="text-sm text-muted">자료 없음</span> : parts ? <>
          <span className="text-sm">{parts.date}</span>
          <b className="whitespace-nowrap text-lg">{parts.time}</b>
          <span className="text-xs text-muted">KST · {meta?.channel ?? "채널 확인"}</span>
          <span className="text-xs text-emerald-600">✓ 수신 완료</span>
        </> : <span className="text-sm text-muted">확인 중</span>}
      </div>
    </div>
    <div className="grid gap-2 border-t border-line pt-3"><b className="text-[#3b4296]">더 탐구해 볼까요?</b><Link href="/play/sat" className="flex items-center justify-between rounded-lg border border-line px-3 py-3 text-[#3b4296]">실제 위성영상 탐구하기<span aria-hidden="true">→</span></Link></div>
  </div>;
}

function formatKstParts(value: Date) {
  const parts = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(value);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return { date: `${get("year")}.${get("month")}.${get("day")}`, time: `${get("hour").padStart(2, "0")}:${get("minute")}` };
}

function WindFlowIcon({ wind }: { wind: number | null }) {
  const speed = wind ?? 0;
  const spinSec = speed > 0.3 ? Math.max(0.8, 6 - speed * 0.45) : 0;
  const flowOpacity = speed > 0.3 ? Math.min(1, 0.45 + speed * 0.08) : 0.3;
  return (
    <svg viewBox="0 0 64 64" className="mx-auto mb-2 h-14 w-14" role="img" aria-label={wind != null ? `풍속 초속 ${wind}미터 풍차` : "풍속 풍차"}>
      <path d="M6 52 Q24 44 42 52 T60 52" fill="#e6f2e4" />
      <path d="M8 20 C16 15, 24 15, 30 19" fill="none" stroke="#3a9bd5" strokeWidth="2.4" strokeLinecap="round" opacity={flowOpacity} />
      <path d="M5 29 C14 25, 22 30, 29 27" fill="none" stroke="#55a7bd" strokeWidth="2.4" strokeLinecap="round" opacity={flowOpacity} />
      <line x1="41" y1="26" x2="41" y2="50" stroke="#7a848d" strokeWidth="2.6" strokeLinecap="round" />
      <g style={spinSec > 0 ? { transformOrigin: "41px 26px", animation: `spin ${spinSec}s linear infinite` } : undefined}>
        <path d="M41 26 L39 12 Q41 10 43 12 Z" fill="#ffffff" stroke="#5a5148" strokeWidth="1" />
        <path d="M41 26 L53 33 Q54 35 51 36 Z" fill="#ffffff" stroke="#5a5148" strokeWidth="1" />
        <path d="M41 26 L29 33 Q28 31 30 29 Z" fill="#ffffff" stroke="#5a5148" strokeWidth="1" />
      </g>
      <circle cx="41" cy="26" r="2.2" fill="#ff8a3d" />
    </svg>
  );
}

function WindCompassIcon({ deg }: { deg: number | null }) {
  return (
    <svg viewBox="0 0 64 64" className="mx-auto mb-2 h-14 w-14" role="img" aria-label={deg != null ? `${compassName(deg)}쪽에서 부는 바람` : "풍향 자료 없음"}>
      <circle cx="32" cy="32" r="25" fill="#f9fbfd" stroke="#d9cdbd" strokeWidth="1.5" />
      <circle cx="32" cy="32" r="20" fill="none" stroke="#ece4d8" strokeWidth="1" strokeDasharray="2 2" />
      <text x="32" y="13" textAnchor="middle" fontSize="8" fontWeight="800" fill="#d9534f">북</text>
      <text x="52" y="35" textAnchor="middle" fontSize="8" fontWeight="700" fill="#78828a">동</text>
      <text x="32" y="56" textAnchor="middle" fontSize="8" fontWeight="700" fill="#78828a">남</text>
      <text x="12" y="35" textAnchor="middle" fontSize="8" fontWeight="700" fill="#78828a">서</text>
      {deg != null && (
        <g transform={`rotate(${deg} 32 32)`}>
          <polygon points="32,15 36.5,33 32,29.5 27.5,33" fill="#ff8a3d" />
          <polygon points="32,49 35,33 32,35.5 29,33" fill="#b0b8c0" />
        </g>
      )}
      <circle cx="32" cy="32" r="2.6" fill="#3b4296" />
    </svg>
  );
}

function SatelliteConceptSvg() {
  return (
    <svg viewBox="0 0 80 56" className="mx-auto mb-1 h-14 w-20 rounded-lg" role="img" aria-label="천리안 2A호 제주 관측 개념도">
      <rect width="80" height="56" rx="8" fill="#0f1933" />
      <circle cx="14" cy="12" r="0.9" fill="#ffffff" opacity="0.8" />
      <circle cx="64" cy="10" r="1.1" fill="#ffd86a" opacity="0.8" />
      <circle cx="70" cy="24" r="0.8" fill="#ffffff" opacity="0.6" />
      <circle cx="10" cy="32" r="0.8" fill="#ffffff" opacity="0.6" />
      <path d="M12 56 A32 32 0 0 1 68 56 Z" fill="#2b6cb0" />
      <path d="M26 56 A20 14 0 0 1 54 56 Z" fill="#4fa3e3" opacity="0.55" />
      <ellipse cx="40" cy="43" rx="6" ry="2.6" fill="#74c69d" stroke="#ffffff" strokeWidth="0.7" />
      <polygon points="40,17 31,42 49,42" fill="#7cc2d6" opacity="0.18" />
      <line x1="40" y1="17" x2="40" y2="41" stroke="#7cc2d6" strokeWidth="1" strokeDasharray="2 2" />
      <rect x="36" y="10" width="8" height="5" rx="1" fill="#e2e8f0" />
      <rect x="27" y="11" width="7" height="3" rx="0.5" fill="#4fa3e3" />
      <rect x="46" y="11" width="7" height="3" rx="0.5" fill="#4fa3e3" />
    </svg>
  );
}

function SunAltitudeSvg({ altitude }: { altitude: number }) {
  const clamped = Math.max(-25, Math.min(90, altitude));
  const rad = (clamped * Math.PI) / 180;
  const r = 24;
  const cx = 40 - Math.cos(rad) * r;
  const cy = 42 - Math.sin(rad) * r;
  const above = altitude >= 0;
  return (
    <svg viewBox="0 0 80 56" className="mx-auto mb-2 h-14 w-20" role="img" aria-label={`해의 고도 ${Math.round(altitude)}도`}>
      <path d="M 16 42 A 24 24 0 0 1 64 42" fill="none" stroke="#d9cdbd" strokeWidth="1.5" strokeDasharray="3 3" />
      <line x1="8" y1="42" x2="72" y2="42" stroke="#b9aa97" strokeWidth="1.5" strokeLinecap="round" />
      {above && <line x1="40" y1="42" x2={cx} y2={cy} stroke="#f39a24" strokeWidth="1.2" strokeDasharray="2 2" opacity="0.7" />}
      <circle cx={cx} cy={cy} r={above ? 6.5 : 5} fill={above ? "#ffc43d" : "#9aa3ab"} opacity={above ? 1 : 0.55} />
      {above && <circle cx={cx} cy={cy} r="9.5" fill="#ffd86a" opacity="0.25" />}
    </svg>
  );
}

function MoonPhaseSvg({ moonName, moonShape }: { moonName: string; moonShape: string }) {
  return (
    <svg viewBox="-36 -36 72 72" className="mx-auto mb-2 h-14 w-14" role="img" aria-label={moonName}>
      <defs>
        <radialGradient id="moonSurface" cx="38%" cy="35%" r="68%">
          <stop offset="0%" stopColor="#fffdf2" />
          <stop offset="65%" stopColor="#f0ead2" />
          <stop offset="100%" stopColor="#dcd3b6" />
        </radialGradient>
      </defs>
      <circle r="30" fill="url(#moonSurface)" />
      <circle cx="-9" cy="-8" r="4.5" fill="#d3c9aa" opacity="0.45" />
      <circle cx="8" cy="6" r="6" fill="#d3c9aa" opacity="0.35" />
      <circle cx="-4" cy="12" r="3" fill="#d3c9aa" opacity="0.4" />
      <path d={moonShape} fill="#263238" opacity="0.88" transform="rotate(180)" />
    </svg>
  );
}

function ExplorationPanelV2({ title, body, links, items = [] }: { title: string; body: string; links: [string, string][]; items?: [React.ReactNode, string, string][] }) {
  return <div className="grid gap-3 rounded-xl border border-line bg-white p-4 text-sm"><b className="text-lg text-[#3b4296]">{title}</b><p>{body}</p>{items.length > 0 && <div className="grid grid-cols-2 gap-2">{items.map(([icon, label, value]) => <div key={label} className="rounded-xl border border-line p-3 text-center"><span className="block text-3xl">{icon}</span><span className="block">{label}</span><b className="block text-lg">{value}</b></div>)}</div>}{links.length > 0 && <div className="grid gap-2 border-t border-line pt-3"><b className="text-[#3b4296]">더 탐구해 볼까요?</b>{links.map(([label, href]) => <Link key={href} href={href} className="flex items-center justify-between rounded-lg border border-line px-3 py-3 text-[#3b4296]">{label}<span aria-hidden="true">→</span></Link>)}</div>}</div>;
}

function RelatedLinks({ links }: { links: [string, string][] }) {
  return <div className="grid gap-2 border-t border-line pt-3"><b className="text-[#3b4296]">더 탐구해 볼까요?</b>{links.map(([label, href]) => <Link key={href} href={href} className="flex items-center justify-between rounded-lg border border-line bg-white px-3 py-2 text-[#3b4296]">{label}<span aria-hidden="true">→</span></Link>)}</div>;
}
