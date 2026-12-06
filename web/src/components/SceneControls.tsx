"use client";

// 3D 제주 아래 조작판: 데이터 겹 고르기 + 오늘 하루 시간 이동(막대 · 재생). 값의 출처를 함께 보여 줍니다.
import Link from "next/link";
import { useEffect, useState } from "react";
import { rainLine, waterFlow } from "@/lib/water";
import type { JejuNow } from "@/lib/now";
import { num } from "@/lib/format";
import { PLACES, placeById } from "@/lib/places";
import { northSouth, seaStations, seaTempColor } from "@/lib/seatemp";
import { ENERGY_SOURCE, solarState, turbineState, windPowerRatio } from "@/lib/energy";
import { dayStart, kstHHMM, LAYERS, sceneStateAt, sourceLabel, tempColor, type LayerId } from "@/lib/timeline";

const REPRESENTATIVE_PLACE_IDS = ["hallasan", "haenyeo", "gotjawal", "space"] as const;
const LAYER_SHORT: Record<LayerId, string> = { base: "장면", wind: "바람길", temp: "높이 차이", seatemp: "바닷물", energy: "풍력·햇빛", water: "빗물 흐름" };

const STEP = 15; // 분

export type Pick = { meters: number; temp: number | null } | null;

type Props = {
  data: JejuNow;
  layer: LayerId;
  onLayer: (l: LayerId) => void;
  minutes: number | null; // 그날 0시부터 몇 분. null 이면 지금
  onMinutes: (m: number | null) => void;
  playing: boolean;
  onPlaying: (p: boolean) => void;
  pick: Pick;
  place?: string | null;
  onPlace?: (id: string | null) => void;
  section?: "all" | "places" | "data" | "time";
};

/** 막대 값 → 장면 시각. */
export function timeOf(data: JejuNow, minutes: number | null): Date | null {
  return minutes == null ? null : new Date(dayStart(data).getTime() + minutes * 60000);
}

export default function SceneControls({ data, layer, onLayer, minutes, onMinutes, playing, onPlaying, pick, place = null, onPlace, section = "all" }: Props) {
  const [placePickerOpen, setPlacePickerOpen] = useState(false);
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

  const at = timeOf(data, minutes);
  const st = sceneStateAt(data, at);
  const hint = LAYERS.find((l) => l.id === layer)!.hint;
  const coastT = data.layers.coast?.temp ?? null;
  const hallT = data.layers.hallasan?.temp ?? null;
  const showPlaces = section === "all" || section === "places";
  const showData = section === "all" || section === "data";
  const showTime = section === "all" || section === "time";

  return (
    <div className="grid gap-3 text-sm">
      {showPlaces && onPlace && (
        <div className="grid gap-2 rounded-card border border-line bg-surface p-4">
          <div className="grid gap-2" role="group" aria-label="장소로 날아가기">
            <div className="flex items-center justify-between gap-2"><span className="font-bold">장소로 날아가기</span><button type="button" onClick={() => setPlacePickerOpen(true)} className="rounded-pill border border-line px-3 py-1 font-bold hover:bg-mist">전체보기</button></div>
            <p className="text-xs font-normal text-muted">어디로 날아갈까요?</p>
            <div className="grid grid-cols-2 gap-2">
              {REPRESENTATIVE_PLACE_IDS.map((id) => { const p = placeById(id)!; return <button key={id} type="button" aria-pressed={place === id} onClick={() => onPlace(id)} className={`rounded-2xl border px-3 py-2 text-left ${place === id ? "border-[#ff8a3d] bg-[#fff1e4] ring-2 ring-[#ff8a3d]/30" : "border-line hover:bg-mist"}`}><b className="block truncate">{p.name}</b><span className="block truncate text-xs text-muted">{p.feature}</span></button>; })}
            </div>
          </div>
          {placeById(place) && (
            <p role="status" className="rounded-xl bg-mist px-3 py-2">
              <b>{placeById(place)!.name}</b> · {placeById(place)!.feature} · 지금 {placeById(place)!.fact(data)}
              {placeById(place)!.chapter && (
                <a href={`/jeju/${placeById(place)!.chapter}`} className="ml-2 font-bold underline">
                  도감에서 보기 →
                </a>
              )}
            </p>
          )}
          {placePickerOpen && (
            <div className="fixed inset-0 z-50 grid place-items-center bg-black/35 p-4" role="presentation" onClick={() => setPlacePickerOpen(false)}>
              <section role="dialog" aria-modal="true" aria-labelledby="place-picker-title" className="max-h-[80vh] w-full max-w-lg overflow-y-auto rounded-[28px] bg-surface p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
                <div className="mb-3 flex items-center justify-between gap-3"><h2 id="place-picker-title" className="text-lg font-extrabold">어디로 날아갈까요?</h2><button type="button" onClick={() => setPlacePickerOpen(false)} className="rounded-pill border border-line px-3 py-1 text-sm">닫기</button></div>
                {(["산·오름", "바다·섬", "숲·생태", "하늘·우주"] as const).map((category) => (
                  <div key={category} className="mb-3 grid gap-1.5"><h3 className="font-bold">{category}</h3><div className="grid gap-1.5 sm:grid-cols-2">{PLACES.filter((p) => p.category === category).map((p) => <button key={p.id} type="button" onClick={() => { onPlace(p.id); setPlacePickerOpen(false); }} className={`rounded-2xl border px-3 py-2 text-left ${place === p.id ? "border-ink bg-ink text-white" : "border-line hover:bg-mist"}`}><b className="block">{p.name}</b><span className="text-xs opacity-75">{p.feature}</span></button>)}</div></div>
                ))}
              </section>
            </div>
          )}
        </div>
      )}
      {showData && <>
      <div className="grid gap-2 rounded-card border border-line bg-surface p-4" role="group" aria-label="데이터 겹 고르기">
        <span className="font-bold">데이터 겹</span>
        <p className="text-xs font-normal text-muted" role="status">{LAYERS.find((item) => item.id === layer)?.label} · {hint}</p>
        <div className="grid grid-cols-3 gap-2">{LAYERS.map((l) => (
          <button
            key={l.id}
            type="button"
            aria-pressed={layer === l.id}
            onClick={() => onLayer(l.id)}
            className={`flex min-h-16 flex-col items-center justify-center rounded-2xl border px-2 py-2 text-center ${layer === l.id ? "border-[#ff8a3d] bg-[#fff1e4] text-ink ring-2 ring-[#ff8a3d]/30" : "border-line hover:bg-mist"}`}
          >
            <span aria-hidden="true" className="text-lg">{l.emoji}</span><b className="text-xs leading-tight">{l.label}</b><span className="text-[10px] text-muted">{LAYER_SHORT[l.id]}</span>
          </button>
        ))}</div>
      <p className="rounded-xl bg-mist px-3 py-2 text-xs">{layer === "base" && "기본: 제주 장면과 현재 바다·하늘을 함께 봐요."}{layer === "wind" && "바람: m/s는 1초에 몇 m 움직이는지예요. 화살표 방향도 실제 바람 자료를 따라가요."}{layer === "temp" && "높이별 기온: ℃는 기온 단위예요. 제주시와 한라산 값을 이어 색으로 보여 줘요."}{layer === "seatemp" && "바다 수온: ℃는 바닷물 온도예요. 관측된 바다 지점끼리 비교해요."}{layer === "energy" && "에너지: 바람 m/s와 해 높이(°)로 풍차와 햇빛 조건을 살펴봐요."}{layer === "water" && "물: cm는 바닷물 높이예요. 비와 물길은 관측 자료가 있는 만큼만 보여 줘요."}</p>
      {layer === "temp" && (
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
      {layer === "seatemp" && <SeaTempPanel data={data} />}
      {layer === "energy" && <EnergyPanel wind={st.wind} windSrc={sourceLabel(st.wind_src)} at={st.at} />}
      {layer === "water" && <WaterPanel data={data} />}
      {layer === "wind" && st.wind == null && <p className="text-xs">이 시각에는 바람 자료가 없어서 화살표를 띄우지 않았어요.</p>}
      </div>
      </>}

      {showTime && <>
      <div className="grid gap-2 rounded-card border border-line bg-surface p-4">
        <span className="font-bold">시간 이동</span>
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
        <div className="flex flex-wrap gap-2">
          {[6, 12, 18, 21].map((hour) => (
            <button key={hour} type="button" onClick={() => { onPlaying(false); onMinutes(hour * 60); }} className={`rounded-pill border px-3 py-1 ${minutes === hour * 60 ? "border-ink bg-ink text-white" : "border-line hover:bg-mist"}`}>
              {hour === 6 ? "아침" : hour === 12 ? "낮" : hour === 18 ? "저녁" : "밤"} {hour}시
            </button>
          ))}
        </div>
        {at && <span className="font-mono text-base">{kstHHMM(at)}</span>}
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
          className={minutes == null ? "opacity-50" : ""}
        />
        <span className="flex justify-between font-mono text-[11px] text-muted" aria-hidden="true">
          <span>0시</span>
          <span>6시</span>
          <span>12시</span>
          <span>18시</span>
          <span>24시</span>
        </span>
      </label>
      <ul className="grid gap-0.5 text-xs text-muted sm:grid-cols-3">
        <li>☀️🌙 해·달 자리: 그 시각으로 계산</li>
        <li>🌊 물 높이 {num(st.tide_cm, " cm", 0)} · {sourceLabel(st.tide_src)}</li>
        <li>
          🌀 바람 {num(st.wind, " m/s")} · ☁️ 구름 {st.sky_code != null ? (st.sky_code === 1 ? "맑음" : st.sky_code === 3 ? "구름많음" : "흐림") : "—"} · {sourceLabel(st.wind_src)}
        </li>
      </ul>
      {at && <p className="text-xs text-muted">시간 이동 중에는 예보나 예측표가 있는 값만 움직여요. 자료가 없는 시각은 풍차를 멈추고 구름을 띄우지 않아요(지어내지 않음).</p>}
      </>}
    </div>
  );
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

