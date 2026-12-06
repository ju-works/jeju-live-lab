"use client";

// 오늘의 제주 · 3D 지도(/map, 예전 홈): 왼쪽은 살아 숨 쉬는 3D 제주, 오른쪽은 수직 사다리 카드.
// 데이터는 hooks/useNow → lib/api.ts → 서버 /now 로만 받습니다.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import JejuSceneView, { type Quality } from "@/components/JejuSceneView";
import type { CameraSnapshot } from "@/components/JejuScene";
import Link from "next/link";
import DemoBanner from "@/components/DemoBanner";
import { CREW, saveMate } from "@/data/crew";
import { useMate } from "@/hooks/useMate";
import CrewPicker from "@/components/CrewPicker";
import EyeLevelPanel from "@/components/EyeLevelPanel";
import SceneControls, { timeOf, type Pick } from "@/components/SceneControls";
import type { LayerId } from "@/lib/timeline";
import ObservationCards from "@/components/ObservationCards";
import { useNow } from "@/hooks/useNow";
import { num, tideTrendLabel } from "@/lib/format";
import { chapterOfDay } from "@/lib/jeju";
import { VIEWPOINTS, type ViewpointId } from "@/lib/scene";
import { sunAltitudeAt } from "@/lib/sun";
import ZoneLink from "@/components/ZoneLink";
import { KidTabs } from "@/components/kid/KidUI";
import { ENGINES, zoneView, type Engine, type Zone } from "@/lib/zones";
import { fetchAsosHistory, type AsosHistoryRecord } from "@/lib/api";

const ORDER: ViewpointId[] = ["sea", "oreum", "hallasan", "space"];
const kstDate = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(new Date());
const shiftDate = (day: string, amount: number) => { const d = new Date(`${day}T12:00:00+09:00`); d.setDate(d.getDate() + amount); return d.toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" }); };

const SMALL_QUERY = "(max-width: 767px)";
function subscribeSmall(onChange: () => void) {
  const media = window.matchMedia(SMALL_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}
function isSmallScreen() {
  return window.matchMedia(SMALL_QUERY).matches;
}

export default function Home() {
  const now = useNow();
  const [viewpoint, setViewpoint] = useState<ViewpointId>("oreum");
  const [no3d, setNo3d] = useState(false);
  const [layer, setLayer] = useState<LayerId>("base");
  const [minutes, setMinutes] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [timeTab, setTimeTab] = useState<"time" | "history">("time");
  const [mapTab, setMapTab] = useState(0);
  const [cloudsVisible, setCloudsVisible] = useState(true);
  const [mapExpanded, setMapExpanded] = useState(false);
  const [pick, setPick] = useState<Pick>(null);
  const [place, setPlace] = useState<string | null>(null);
  const [placeSnapshot, setPlaceSnapshot] = useState<CameraSnapshot | null>(null);
  const [restoreSnapshot, setRestoreSnapshot] = useState<CameraSnapshot | null>(null);
  const [historyDay, setHistoryDay] = useState(kstDate);
  const [historyActive, setHistoryActive] = useState(false);
  const [historyRecords, setHistoryRecords] = useState<AsosHistoryRecord[]>([]);
  const [historyStatus, setHistoryStatus] = useState<"idle" | "loading" | "ok" | "empty" | "error">("idle");
  const historyCache = useRef(new Map<string, AsosHistoryRecord[]>());
  const loadHistory = useCallback(async (day: string) => {
    setHistoryDay(day); setHistoryActive(true); setMinutes(12 * 60);
    const cached = historyCache.current.get(day);
    if (cached) { setHistoryRecords(cached); setHistoryStatus(cached.length ? "ok" : "empty"); return; }
    setHistoryStatus("loading"); setHistoryRecords([]);
    try { const result = await fetchAsosHistory(day); if (result.status !== "ok") throw new Error(result.error ?? "자료 없음"); historyCache.current.set(day, result.records); setHistoryRecords(result.records); setHistoryStatus(result.records.length ? "ok" : "empty"); }
    catch { setHistoryStatus("error"); }
  }, []);
  // 3D 누르기 → 바다 · 땅 · 한라산 꼭대기 시점, 그리고 에너지 · 우주 · 바이오로 잇기(lib/zones.ts)
  const [zone, setZone] = useState<Zone | null>(null);
  const [engine, setEngine] = useState<Engine | null>(null);
  const [viewKey, setViewKey] = useState(0);
  const goView = (id: ViewpointId) => {
    setViewpoint(id);
    setViewKey((k) => k + 1); // 같은 시점 단추를 다시 눌러도 돌아오게
  };
  const resetPlace = () => {
    setPlace(null);
    if (placeSnapshot) setRestoreSnapshot(placeSnapshot);
  };
  const onCameraSnapshot = useCallback((snapshot: CameraSnapshot) => {
    setPlaceSnapshot((current) => current ?? snapshot);
  }, []);
  const onRestoreComplete = useCallback(() => {
    setPlaceSnapshot(null);
    setRestoreSnapshot(null);
  }, []);
  const onScenePick = (info: (Pick & { zone?: Zone }) | null) => {
    setPick(info);
    if (!info?.zone) return;
    setZone(info.zone);
    setEngine(null);
    setPlace(null);
    const v = zoneView(info.zone);
    if (v) setViewpoint(v); // 장면이 이미 그 시점으로 날아가는 중이라 단추 표시만 맞춰요
  };
  const goEngine = (e: Engine) => {
    setEngine(e);
    setPlace(null);
    setLayer(ENGINES[e].layer);
    goView(ENGINES[e].view);
  };
  useEffect(() => {
    // 도감 · 연구소 카드에서 "/map?place=hallasan" 처럼 오면 그 장소로 날아갑니다.
    const id = new URLSearchParams(window.location.search).get("place");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (id) setPlace(id);
  }, []);
  // 휴대폰처럼 작은 화면은 처음부터 가볍게 그립니다(그림자 끔, 해상도 낮춤). 단추로 바꾸면 그 선택을 따릅니다.
  const smallScreen = useSyncExternalStore(subscribeSmall, isSmallScreen, () => false);
  const [chosen, setChosen] = useState<Quality | null>(null);
  const quality: Quality = chosen ?? (smallScreen ? "low" : "high");
  const setQuality = (next: (q: Quality) => Quality) => setChosen(next(quality));
  const onUnsupported = useCallback(() => setNo3d(true), []);
  const data = now.status === "ready" ? now.data : null;
  const historicalRecord = historyActive && historyRecords.length ? historyRecords.reduce((best, item) => Math.abs(new Date(item.observed_at).getTime() - new Date(`${historyDay}T12:00:00+09:00`).getTime()) < Math.abs(new Date(best.observed_at).getTime() - new Date(`${historyDay}T12:00:00+09:00`).getTime()) ? item : best) : null;
  const sceneData = data && historyActive ? { ...data, updated_at: historicalRecord?.observed_at ?? `${historyDay} 12:00`, layers: { ...data.layers, coast: historicalRecord && data.layers.coast ? { ...data.layers.coast, temp: historicalRecord.temp, wind: historicalRecord.wind, wind_dir: historicalRecord.wind_dir, humidity: historicalRecord.humidity, rain_1h: historicalRecord.rain, observed_at: historicalRecord.observed_at, source: historicalRecord.source, sky_code: null, sky_label: null } : null, sea: null, hallasan: null, sky: null, space: null }, observations: undefined } : data;
  // 해 높이(도)는 데이터가 아니라 지금 시각으로 계산합니다. 새 데이터를 받을 때마다 다시 계산해요.
  const sunAltitude = data ? sunAltitudeAt(data.updated_at) : null;

  const mate = useMate();
  return (
    <main className="mx-auto grid max-w-6xl gap-4 px-4 py-5">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <h1 className="text-2xl font-bold">지금, 제주는</h1>
        {data && <p className="text-sm text-muted">서버가 데이터를 모은 시각 {data.updated_at.slice(11, 16)}</p>}
      </header>
      <DemoBanner data={data} />
      {/* 세로로 길게 내리지 않게: 3D 지도 · 지금 값 · 이야기 · 친구를 탭으로(3D 는 첫 탭) */}
      <KidTabs value={mapTab} onChange={setMapTab}
        label="지도 화면 고르기"
        tabs={[
          {
            id: "map",
            emoji: "🗺️",
            label: "3D 지도",
            panel: (
        <section className={`grid gap-3 ${mapExpanded ? "" : "lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]"} lg:items-start`}>
          <div className="grid gap-2">
          <div className="relative h-[340px] overflow-hidden rounded-card border border-line bg-surface md:h-[420px]">
            {no3d ? (
              <p className="flex h-full items-center justify-center p-6 text-center text-sm text-muted">
                이 컴퓨터에서는 3D 화면을 보여 줄 수 없어요. 오른쪽 카드로 지금의 제주를 볼 수 있어요.
              </p>
            ) : (
              <JejuSceneView
                data={data}
                viewpoint={viewpoint}
                quality={quality}
                onUnsupported={onUnsupported}
                time={data ? timeOf(data, minutes) : null}
                layer={layer}
                cloudsVisible={cloudsVisible}
                onPick={onScenePick}
                place={place}
                viewKey={viewKey}
                onCameraSnapshot={onCameraSnapshot}
                restoreCamera={restoreSnapshot}
                onRestoreComplete={onRestoreComplete}
                className="h-full"
              />
            )}
            <button type="button" onClick={() => setMapExpanded((v) => !v)} className="absolute left-2 top-2 rounded-pill border border-line bg-surface/90 px-3 py-1.5 text-xs font-bold shadow-sm backdrop-blur">{mapExpanded ? "지도 전체보기 닫기" : "지도 전체보기"}</button>
            {!no3d && <div className="absolute right-2 top-2 flex gap-1.5">
              <button type="button" onClick={() => setCloudsVisible((v) => !v)} aria-pressed={cloudsVisible} className={`rounded-pill border bg-surface/90 px-3 py-1.5 text-xs font-bold shadow-sm backdrop-blur ${cloudsVisible ? "border-ink text-ink" : "border-line text-muted"}`}>☁️ 구름 {cloudsVisible ? "ON" : "OFF"}</button>
              <button
                type="button"
                onClick={() => setQuality((q) => (q === "high" ? "low" : "high"))}
                className="rounded-pill border border-line bg-surface/85 px-3 py-1.5 text-xs backdrop-blur"
                aria-label={`화질 바꾸기 (지금 ${quality === "high" ? "고화질" : "가볍게"})`}
              >
                {quality === "high" ? "고화질 ✓" : "가볍게 ✓"}
              </button>
            </div>}
            <div className="absolute inset-x-2 bottom-2 flex flex-wrap gap-1.5" role="group" aria-label="어디에서 볼까요">
              {ORDER.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => goView(id)}
                  aria-pressed={viewpoint === id}
                  className={`rounded-pill border px-3 py-1.5 text-sm backdrop-blur ${
                    viewpoint === id ? "border-ink bg-ink text-white" : "border-line bg-surface/85 text-ink"
                  }`}
                >
                  {VIEWPOINTS[id].label} <span className="font-mono text-xs opacity-70">{VIEWPOINTS[id].altitude}</span>
                </button>
              ))}
            </div>
          </div>
          {!no3d && <ZoneLink zone={zone} engine={engine} onEngine={goEngine} />}
          {!no3d && (
            <div className="grid gap-3 rounded-card border border-line bg-surface p-3">
            <div className="grid grid-cols-2 gap-1 rounded-full border border-line p-1"><button type="button" onClick={() => setTimeTab("time")} className={`rounded-full px-3 py-1 text-xs font-bold ${timeTab === "time" ? "border border-[#ff8a3d] text-[#c0531a]" : "text-muted"}`}>시간 이동</button><button type="button" onClick={() => setTimeTab("history")} className={`rounded-full px-3 py-1 text-xs font-bold ${timeTab === "history" ? "border border-[#ff8a3d] text-[#c0531a]" : "text-muted"}`}>최근 30일 시간 여행</button></div>
            {timeTab === "time" && <SceneControls section="time" data={sceneData ?? data} layer={layer} onLayer={setLayer} minutes={minutes} onMinutes={setMinutes} playing={playing} onPlaying={setPlaying} pick={pick} />}
            {timeTab === "history" && <>
              <SceneControls section="time" data={sceneData ?? data} layer={layer} onLayer={setLayer} minutes={minutes} onMinutes={setMinutes} playing={playing} onPlaying={setPlaying} pick={pick} />
              <div className="grid gap-2 border-t border-line pt-3">
              <div className="flex items-center justify-between gap-2"><b>최근 30일 시간 여행</b><span className="text-xs text-muted">KST</span></div>
              <div className="flex items-center justify-between gap-3"><span>탐구 날짜</span><label className="flex items-center gap-2 rounded-pill border border-line px-3 py-1.5"><span aria-hidden="true">▣</span><input type="date" value={historyDay} min={shiftDate(kstDate(), -29)} max={kstDate()} onChange={(e) => void loadHistory(e.target.value)} className="w-32 bg-transparent text-sm" aria-label="관측 날짜 선택" /></label></div>
              <div className="grid grid-cols-3 gap-2"><button type="button" className="rounded-pill border border-line px-2 py-1" onClick={() => void loadHistory(kstDate())}>오늘</button><button type="button" className="rounded-pill border border-line px-2 py-1" onClick={() => void loadHistory(shiftDate(kstDate(), -1))}>어제</button><button type="button" className="rounded-pill border border-line px-2 py-1" onClick={() => void loadHistory(shiftDate(kstDate(), -7))}>일주일 전</button></div>
              <span className="text-xs text-muted">선택 가능 기간: {shiftDate(kstDate(), -29)} ~ {kstDate()} · {historyStatus === "loading" ? "불러오는 중" : historyStatus === "error" ? "자료 오류" : historyStatus === "empty" ? "자료 없음" : historyActive ? `${historyRecords.length}건 과거 관측` : "오늘 관측"}</span>
              </div>
            </>}
            </div>
          )}
          {!data && <div className="grid gap-3 rounded-card border border-line bg-surface p-3"><h2 className="font-bold">오늘의 관측값</h2><p className="text-sm text-muted">불러오는 중…</p><div className="grid grid-cols-3 gap-2 text-center"><div className="rounded-xl border border-line p-2">🌬️<b className="block">자료 없음</b><span className="text-xs text-muted">바람</span></div><div className="rounded-xl border border-line p-2">🌡️<b className="block">자료 없음</b><span className="text-xs text-muted">제주시 기온</span></div><div className="rounded-xl border border-line p-2">🌊<b className="block">자료 없음</b><span className="text-xs text-muted">물 높이</span></div></div></div>}
          {data && (
            <div className="grid gap-3 rounded-card border border-line bg-surface p-3"><h2 className="font-bold">오늘의 관측값</h2><div className="grid grid-cols-3 gap-2 text-center"><div className="rounded-xl border border-line p-2"><span className="block">🌬️</span><b className="block">{num(data.layers.coast?.wind, " m/s")}</b><span className="text-xs text-muted">바람</span></div><div className="rounded-xl border border-line p-2"><span className="block">🌡️</span><b className="block">{num(data.layers.coast?.temp, "℃")}</b><span className="text-xs text-muted">제주시 기온</span></div><div className="rounded-xl border border-line p-2"><span className="block">🌊</span><b className="block">{num(data.layers.sea?.tide_cm, " cm", 0)}</b><span className="text-xs text-muted">물 높이</span></div></div><div className="rounded-xl border border-line p-3 text-xs"><b>오늘의 관측 힌트</b><p className="text-muted">원하는 데이터 겹을 고르고 3D 땅을 눌러 값을 비교해 보세요.</p><span className="text-muted">{data.demo ? "데모 값" : "실시간 관측"} · 출처는 각 데이터 설명에 표시됩니다.</span></div><button type="button" onClick={() => { setTimeTab("time"); setMapTab(1); }} className="flex items-center justify-between rounded-xl border border-line px-3 py-2 text-sm">제주의 관측값 더 살펴보기 <span aria-hidden="true">→</span></button></div>
          )}
          <MapExplanation />
          </div>
          {!mapExpanded && <div className="grid gap-2">
          {!no3d && (
            <>
              <SceneControls section="places" data={sceneData ?? data} layer={layer} onLayer={setLayer} minutes={minutes} onMinutes={setMinutes} playing={playing} onPlaying={setPlaying} pick={pick} place={place} onPlace={setPlace} onPlaceReset={resetPlace} />
              <SceneControls section="data" data={sceneData ?? data} layer={layer} onLayer={setLayer} minutes={minutes} onMinutes={setMinutes} playing={playing} onPlaying={setPlaying} pick={pick} engine={engine} />
            </>
          )}
          {data && (
            <details className="hidden">
              <summary className="cursor-pointer font-medium">3D 지도는 이렇게 만들었어요</summary>
              <div className="grid gap-3 border-b border-line pb-3">
                <p className="font-bold text-muted">제주의 실제 자연환경과 관측자료를 활용해 살아 움직이는 3D 지도를 만들었어요.</p>
                <div className="grid gap-2 border-t border-line pt-3">
                  <p className="font-bold text-muted">실제 데이터가 지도에 반영되는 원리</p>
                  <div className="grid gap-2 [&>div+div]:border-t [&>div+div]:border-line [&>div+div]:pt-2">
                    <div className="flex gap-2"><span aria-hidden="true">🌬️</span><p><b>바람과 풍차</b><br />관측된 바람의 세기에 따라 풍차의 회전 속도가 달라져요.</p></div>
                    <div className="flex gap-2"><span aria-hidden="true">🌊</span><p><b>바다 높이</b><br />제주항 조위 자료를 활용해 밀물과 썰물에 따른 바다 높이를 표현해요.</p></div>
                    <div className="flex gap-2"><span aria-hidden="true">☀️</span><p><b>하늘·해·달</b><br />선택한 날짜와 시간에 따라 하늘빛, 해와 달의 위치, 달의 모양을 계산해요.</p></div>
                    <div className="flex gap-2"><span aria-hidden="true">🏔️</span><p><b>한라산의 눈</b><br />한라산 기온이 영하일 때 눈을 표현해요. 실제 적설량과는 다를 수 있어요.</p></div>
                    <div className="flex gap-2"><span aria-hidden="true">☁️</span><p><b>구름</b><br />기상청 하늘 상태에 따라 구름의 양을 표현하고, 풍향에 따라 움직이는 방향이 달라져요.</p></div>
                    <div className="flex gap-2"><span aria-hidden="true">📅</span><p><b>시간 여행</b><br />최근 30일간의 지원되는 기상 관측자료를 활용해 날짜와 시간에 따른 제주의 변화를 살펴볼 수 있어요.</p></div>
                  </div>
                </div>
              </div>
              <div className="grid gap-2 border-b border-line py-3"><b>제주의 지형과 시각적 표현</b><p>실제 고도 자료(약 30m 간격)를 바탕으로 지형을 만들고, 높이 차이를 쉽게 관찰할 수 있도록 2.5배 강조했어요.</p><p>풍력발전기는 실제 풍력단지가 있는 행원·가시리·신창의 대략적인 위치에 배치했어요.</p></div>
              <div className="grid gap-2 py-3"><b>알아두세요</b><p>바다 높이 변화와 풍력발전기 크기는 관찰하기 쉽도록 확대했어요. 바닷속 지형은 실제 수심이 아닌 시각적 표현이며, 과거 관측자료가 제공되지 않는 항목은 자료 없음으로 표시해요.</p></div>
            <ul className="hidden">
              <li>풍차 빠르기 = 제주시 바람 {num(data.layers.coast?.wind, " m/s")}</li>
              <li>바다 높이 = 제주항 조위 {num(data.layers.sea?.tide_cm, " cm", 0)} · {tideTrendLabel(data.layers.sea?.tide_trend)}</li>
              <li>하늘빛·해·달 자리 = 지금 시각으로 계산 · 달 모양 = 달 나이 {num(data.layers.sky?.moon_age, "일")}</li>
              <li>한라산 눈 = 한라산 기온이 영하일 때 (지금 {num(data.layers.hallasan?.temp, "℃")})</li>
              <li>구름 양 = 기상청 하늘 상태 ({data.layers.coast?.sky_label ?? "—"}) · 흘러가는 쪽 = 실제 바람 방향</li>
              <li className="sm:col-span-2">
                땅은 실제 높이 자료(약 30m 간격)로 세우고 높이만 2.5배 키웠어요. 바다 높이 변화와 풍력발전기 크기는 잘 보이게 크게 그렸고,
                풍력발전기는 실제 풍력단지가 있는 지역(행원·가시리·신창)의 대략적 위치에 세웠어요. 바닷속은 자료에 깊이가 없어서 해안에서 멀수록 깊어 보이게 칠한 표현이에요.
              </li>
            </ul>
            </details>
          )}
          </div>}
        </section>
            ),
          },
          {
            id: "now",
            emoji: "📏",
            label: "지금 값",
            panel: (
        <aside className="rounded-card border border-line bg-surface p-4">
          <h2 className="mb-3 font-bold">바다에서 우주까지, 지금 값</h2>
          {now.status === "loading" && <p role="status" className="text-sm text-muted">제주 데이터를 불러오는 중이에요...</p>}
          {now.status === "error" && (
            <p role="alert" className="text-sm text-muted">
              서버에서 데이터를 받지 못했어요. 서버(api)가 켜져 있는지 확인해 주세요.
            </p>
          )}
          {data && <ObservationCards data={data} />}
        </aside>
            ),
          },
          { id: "story", emoji: "📖", label: "이야기", panel: data ? <EyeLevelPanel data={data} sunAltitude={sunAltitude} /> : <p className="text-sm text-muted">제주 데이터를 불러오는 중이에요...</p> },
          {
            id: "mate",
            emoji: "🍊",
            label: "친구",
            panel: (
              <>
      {/* 탐구 친구(새 5종 + 5인방): 왼쪽은 고른 친구 한 명 + 2줄 말풍선, 오른쪽은 좌우로 넘기며 고르기(하나만 강조) */}
      <section className="grid grid-cols-1 items-stretch gap-3 rounded-[28px] bg-[#fbf5ea] p-3 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] md:gap-4 md:p-4">
        <div className="relative grid min-h-[200px] grid-cols-[auto_minmax(0,1fr)] items-end gap-3 overflow-hidden rounded-[22px] px-4 pb-4 pt-6 sm:min-h-[240px] sm:gap-5 sm:px-6" style={{ background: `linear-gradient(180deg, ${CREW[mate].color}22, #fff6e6)` }}>
          <img key={mate} src={CREW[mate].img} alt={CREW[mate].name} height={220} className="squish-in h-32 w-auto object-contain drop-shadow-[0_8px_8px_rgba(0,0,0,0.12)] sm:h-52" />
          <div className="relative mb-10 grid gap-0.5 self-center rounded-2xl bg-white px-3 py-2.5 shadow-sm sm:px-4 sm:py-3 before:absolute before:-left-1.5 before:top-1/2 before:h-3 before:w-3 before:-translate-y-1/2 before:rotate-45 before:bg-white sm:mb-12">
            <span className="break-keep text-sm font-bold leading-snug sm:text-lg">{CREW[mate].lines[0]}</span>
            <span className="break-keep text-xs font-light leading-snug sm:text-base">{CREW[mate].lines[1]}</span>
          </div>
        </div>
        <div className="grid min-w-0 content-center gap-3">
          <p className="text-sm font-bold text-muted">누구랑 탐구할까? <span className="font-light">· 좌우로 넘겨 보세요</span></p>
          <CrewPicker value={mate} onChange={saveMate} />
          <Link href={CREW[mate].href} className="squishy flex min-h-11 items-center justify-between gap-2 rounded-2xl bg-white px-4 py-2 text-sm hover:shadow-md">
            <span className="min-w-0 truncate font-light">{CREW[mate].role}</span>
            <b className="shrink-0" style={{ color: CREW[mate].color }}>같이 가기 →</b>
          </Link>
        </div>
      </section>
      {data && (() => {
        const today = chapterOfDay(new Date(data.updated_at));
        return (
          <Link href={`/jeju/${today.id}`} className="flex flex-wrap items-center gap-3 rounded-card border border-line bg-surface px-4 py-3 hover:shadow-md">
            <span className="text-3xl" aria-hidden="true">{today.emoji}</span>
            <span className="grid min-w-0 flex-1">
              <span className="text-xs text-muted">제주 자연 도감 · 오늘의 한 장</span>
              <b>제{today.no}장 {today.title}</b>
              <span className="text-sm text-muted">🤔 {today.question}</span>
            </span>
            <span className="text-sm font-bold">읽기 →</span>
          </Link>
        );
      })()}
              </>
            ),
          },
        ].filter((tab) => tab.id !== "mate")}
      />


      <footer className="grid gap-1 border-t border-line pt-3 text-xs text-muted">
        <p>데이터: 기상청 · 국립해양조사원 · 한국천문연구원 (공공데이터포털), 우주정거장 위치: Where the ISS at</p>
        <p>3D 지형: 높이 자료 AWS Terrain Tiles (Mapzen terrarium) · 하늘: Preetham 대기 산란 모델 (three.js)</p>
        <p>
          3D 땅 사진: Sentinel-2 cloudless 2024 —{" "}
          <a href="https://s2maps.eu" className="underline">
            s2maps.eu
          </a>{" "}
          by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2024), CC BY-NC-SA 4.0 · 밝기·색을 바꾸고 높이로 칠한 색과 섞었어요
        </p>
      </footer>
    </main>
  );
}
function MapExplanation() {
  return (
    <details className="text-xs text-muted">
      <summary className="cursor-pointer font-medium text-[#806f62]">3D 지도는 이렇게 만들었어요</summary>
      <div className="mt-2 grid gap-2 border-t border-line pt-2">
        <p>제주의 실제 자연환경과 관측자료를 활용해 살아 움직이는 3D 지도를 만들었어요.</p>
        <p><b>바람과 풍차</b> · 관측된 바람의 세기에 따라 풍차의 회전 속도가 달라져요.</p>
        <p><b>바다 높이</b> · 제주항 조위 자료를 활용해 밀물과 썰물에 따른 바다 높이를 표현해요.</p>
        <p><b>하늘·해·달</b> · 선택한 날짜와 시간에 따라 하늘빛과 해·달의 위치를 계산해요.</p>
        <p><b>구름·시간 여행</b> · 기상청 상태와 최근 30일 지원 관측자료를 활용해요.</p>
      </div>
    </details>
  );
}
