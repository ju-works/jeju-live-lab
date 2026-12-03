"use client";

// 앱(Flutter)에 끼워 넣는 3D 제주 — 메뉴 없이 3D 만 화면 가득. 주소의 ?topic= 으로 시점 · 데이터 겹을 고릅니다.
// (강사님 샘플 jeju-hanbakwi 의 /embed/map3d 와 같은 방식. 앱 쪽: app/lib/widgets/web_frame.dart)
// 지도(/map)와 같이: 바다 · 땅 · 한라산 꼭대기를 누르면 그 시점으로 날아가고, 아래 작은 판에서 에너지 · 우주 · 바이오로 이어져요.
// ?topic= 에는 energy · space · bio 도 쓸 수 있어요.
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useState } from "react";
import JejuSceneView from "@/components/JejuSceneView";
import ZoneLink from "@/components/ZoneLink";
import { useNow } from "@/hooks/useNow";
import type { ViewpointId } from "@/lib/scene";
import type { LayerId } from "@/lib/timeline";
import { ENGINES, zoneView, type Engine, type Zone } from "@/lib/zones";

const TOPIC: Record<string, { view: ViewpointId; layer: LayerId }> = {
  wind: { view: "oreum", layer: "wind" },
  sun: { view: "oreum", layer: "base" },
  sea: { view: "sea", layer: "base" },
  mountain: { view: "hallasan", layer: "temp" },
  space: { view: "space", layer: "base" },
  energy: { view: ENGINES.energy.view, layer: ENGINES.energy.layer },
  bio: { view: ENGINES.bio.view, layer: ENGINES.bio.layer },
};

function Embed() {
  const params = useSearchParams();
  const topic = params.get("topic") ?? "";
  const t = TOPIC[topic] ?? TOPIC.wind;
  const now = useNow();
  const onUnsupported = useCallback(() => {}, []);
  // 누르기 · 엔진 고르기로 바뀌는 시점과 겹(처음엔 주소의 topic). 앱이 topic 을 바꾸면 새 주소로 다시 열려요.
  const [view, setView] = useState<ViewpointId>(t.view);
  const [layer, setLayer] = useState<LayerId>(t.layer);
  const [viewKey, setViewKey] = useState(0);
  const [zone, setZone] = useState<Zone | null>(null);
  const [engine, setEngine] = useState<Engine | null>(topic in ENGINES ? (topic as Engine) : null);
  const onPick = useCallback((info: { zone: Zone } | null) => {
    if (!info) return;
    setZone(info.zone);
    setEngine(null);
    const v = zoneView(info.zone);
    if (v) setView(v);
  }, []);
  const goEngine = (e: Engine) => {
    setEngine(e);
    setView(ENGINES[e].view);
    setLayer(ENGINES[e].layer);
    setViewKey((k) => k + 1);
  };
  return (
    <div className="fixed inset-0 z-50 bg-[#dce9ef]">
      <JejuSceneView data={now.status === "ready" ? now.data : null} viewpoint={view} layer={layer} quality={params.get("q") === "low" ? "low" : "high"} onUnsupported={onUnsupported} place={params.get("place")} onPick={onPick} viewKey={viewKey} className="h-full" />
      {params.get("panel") !== "0" && (
        <div className="absolute inset-x-2 bottom-2 sm:right-auto sm:w-[340px]">
          <ZoneLink zone={zone} engine={engine} onEngine={goEngine} links={false} compact />
        </div>
      )}
    </div>
  );
}

export default function EmbedJeju3d() {
  return (
    <Suspense>
      <Embed />
    </Suspense>
  );
}
