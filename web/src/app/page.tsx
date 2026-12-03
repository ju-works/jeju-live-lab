"use client";

// 오늘의 제주 (홈): 왼쪽은 살아 숨 쉬는 3D 제주, 오른쪽은 수직 사다리 카드.
// 데이터는 hooks/useNow → lib/api.ts → 서버 /now 로만 받습니다.
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import JejuSceneView, { type Quality } from "@/components/JejuSceneView";
import Link from "next/link";
import DemoBanner from "@/components/DemoBanner";
import CrewBubble from "@/components/CrewBubble";
import { CREW, CREW_ORDER } from "@/data/crew";
import EyeLevelPanel from "@/components/EyeLevelPanel";
import SceneControls, { timeOf, type Pick } from "@/components/SceneControls";
import type { LayerId } from "@/lib/timeline";
import LadderPanel from "@/components/LadderPanel";
import { useNow } from "@/hooks/useNow";
import { num, tideTrendLabel } from "@/lib/format";
import { chapterOfDay } from "@/lib/jeju";
import { VIEWPOINTS, type ViewpointId } from "@/lib/scene";
import { sunAltitudeAt } from "@/lib/sun";

const ORDER: ViewpointId[] = ["sea", "oreum", "hallasan", "space"];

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
  const [pick, setPick] = useState<Pick>(null);
  const [place, setPlace] = useState<string | null>(null);
  useEffect(() => {
    // 도감 · 연구소 카드에서 "/?place=hallasan" 처럼 오면 그 장소로 날아갑니다.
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
  // 해 높이(도)는 데이터가 아니라 지금 시각으로 계산합니다. 새 데이터를 받을 때마다 다시 계산해요.
  const sunAltitude = data ? sunAltitudeAt(data.updated_at) : null;

  return (
    <main className="mx-auto grid max-w-6xl gap-4 px-4 py-5">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <h1 className="text-2xl font-bold">지금, 제주는</h1>
        {data && <p className="text-sm text-muted">서버가 데이터를 모은 시각 {data.updated_at.slice(11, 16)}</p>}
      </header>
      <DemoBanner data={data} />
      {/* 제주 탐구 5인방: 전신 무대 + 뀰 말풍선이 중심, 옆에는 같은 규격의 얼굴 배지(전신 그림 위쪽만 보이게) */}
      <section className="grid items-stretch gap-3 rounded-[28px] bg-[#fbf5ea] p-3 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] md:gap-4 md:p-4">
        <div className="flex min-h-[180px] items-end justify-around gap-1 rounded-[22px] bg-gradient-to-b from-[#dff0ff] to-[#fff6e6] px-2 pb-3 pt-5 sm:min-h-[240px] md:min-h-[280px]">
          {CREW_ORDER.map((id, n) => (
            <figure key={id} className={`grid min-w-0 justify-items-center gap-1.5 ${n % 2 ? "floaty" : "floaty-late"}`}>
              <img src={CREW[id].img} alt="" height={200} className={`w-auto max-w-full object-contain drop-shadow-[0_6px_6px_rgba(0,0,0,0.12)] ${id === "gyul" ? "h-28 sm:h-44 md:h-52" : "h-24 sm:h-36 md:h-40"}`} />
              <figcaption className="whitespace-nowrap rounded-full bg-white px-2.5 py-0.5 text-xs font-bold sm:text-sm" style={{ color: CREW[id].color }}>{CREW[id].name}</figcaption>
            </figure>
          ))}
        </div>
        <div className="grid content-center gap-3 md:gap-4">
          <CrewBubble id="gyul" size={72} />
          <ul className="grid grid-cols-5 gap-1.5 sm:gap-2">
            {CREW_ORDER.map((id) => (
              <li key={id} className="min-w-0">
                <Link href={CREW[id].href} className="squishy grid h-full justify-items-center gap-1.5 rounded-2xl bg-white px-1 py-2 text-center hover:shadow-md">
                  <span className="block h-11 w-11 overflow-hidden rounded-xl bg-[#fff3e6] sm:h-14 sm:w-14">
                    <img src={CREW[id].img} alt="" width={56} height={56} className="h-full w-full object-cover object-top" />
                  </span>
                  <b className="whitespace-nowrap text-xs leading-none" style={{ color: CREW[id].color }}>{CREW[id].name}</b>
                  <span className="hidden w-full truncate text-[10px] font-light leading-none text-muted sm:block">{CREW[id].role.split(" · ")[0]}</span>
                </Link>
              </li>
            ))}
          </ul>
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

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className="grid gap-2">
          <div className="relative h-[420px] overflow-hidden rounded-card border border-line bg-surface md:h-[540px]">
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
                onPick={setPick}
                place={place}
                className="h-full"
              />
            )}
            {!no3d && (
              <button
                type="button"
                onClick={() => setQuality((q) => (q === "high" ? "low" : "high"))}
                className="absolute right-2 top-2 rounded-pill border border-line bg-surface/85 px-3 py-1 text-xs backdrop-blur"
                aria-label={`화질 바꾸기 (지금 ${quality === "high" ? "고화질" : "가볍게"})`}
              >
                {quality === "high" ? "고화질 ✓" : "가볍게 ✓"}
              </button>
            )}
            <div className="absolute inset-x-2 bottom-2 flex flex-wrap gap-1.5" role="group" aria-label="어디에서 볼까요">
              {ORDER.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setViewpoint(id)}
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
          {data && !no3d && (
            <SceneControls data={data} layer={layer} onLayer={setLayer} minutes={minutes} onMinutes={setMinutes} playing={playing} onPlaying={setPlaying} pick={pick} place={place} onPlace={setPlace} />
          )}
          {data && (
            <details className="text-xs text-muted">
              <summary className="cursor-pointer font-medium">3D 지도는 이렇게 만들었어요</summary>
            <ul className="grid gap-1 pt-1 sm:grid-cols-2">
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
        </section>

        <aside className="rounded-card border border-line bg-surface p-4">
          <h2 className="mb-3 font-bold">바다에서 우주까지, 지금 값</h2>
          {now.status === "loading" && <p role="status" className="text-sm text-muted">제주 데이터를 불러오는 중이에요...</p>}
          {now.status === "error" && (
            <p role="alert" className="text-sm text-muted">
              서버에서 데이터를 받지 못했어요. 서버(api)가 켜져 있는지 확인해 주세요.
            </p>
          )}
          {data && <LadderPanel data={data} />}
        </aside>
      </div>

      {data && <EyeLevelPanel data={data} sunAltitude={sunAltitude} />}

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
