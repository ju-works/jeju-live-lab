"use client";

// 앱(Flutter)에 끼워 넣는 3D 제주 — 메뉴 없이 3D 만 화면 가득. 주소의 ?topic= 으로 시점 · 데이터 겹을 고릅니다.
// (강사님 샘플 jeju-hanbakwi 의 /embed/map3d 와 같은 방식. 앱 쪽: app/lib/widgets/web_frame.dart)
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback } from "react";
import JejuSceneView from "@/components/JejuSceneView";
import { useNow } from "@/hooks/useNow";
import type { ViewpointId } from "@/lib/scene";
import type { LayerId } from "@/lib/timeline";

const TOPIC: Record<string, { view: ViewpointId; layer: LayerId }> = {
  wind: { view: "oreum", layer: "wind" },
  sun: { view: "oreum", layer: "base" },
  sea: { view: "sea", layer: "base" },
  mountain: { view: "hallasan", layer: "temp" },
  space: { view: "space", layer: "base" },
};

function Embed() {
  const params = useSearchParams();
  const t = TOPIC[params.get("topic") ?? ""] ?? TOPIC.wind;
  const now = useNow();
  const onUnsupported = useCallback(() => {}, []);
  return (
    <div className="fixed inset-0 z-50 bg-[#dce9ef]">
      <JejuSceneView data={now.status === "ready" ? now.data : null} viewpoint={t.view} layer={t.layer} quality={params.get("q") === "low" ? "low" : "high"} onUnsupported={onUnsupported} place={params.get("place")} className="h-full" />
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
