import type { JejuNow } from "@/lib/now";

type LayerKey = "sea" | "coast" | "hallasan" | "sky";

function fillObject<T extends Record<string, unknown>>(live: T, demo: T): [T, boolean] {
  let used = false;
  const result = { ...live };
  const target = result as Record<string, unknown>;
  for (const key of Object.keys(demo)) {
    if (target[key] == null && demo[key] != null) {
      target[key] = demo[key];
      used = true;
    }
  }
  return [result, used];
}

/** 실시간 응답의 null 항목만 2026-12-01 데모 응답으로 보완합니다. ISS/위성 등 정상 레이어는 건드리지 않습니다. */
export function fillMissingWithDemo(live: JejuNow, demo: JejuNow): JejuNow {
  let used = false;
  const layers = { ...live.layers };
  const targetLayers = layers as Record<LayerKey, JejuNow["layers"][LayerKey]>;
  const keys: LayerKey[] = ["sea", "coast", "hallasan", "sky"];
  for (const key of keys) {
    const current = live.layers[key];
    const fallback = demo.layers[key];
    if (current == null && fallback != null) {
      targetLayers[key] = fallback;
      used = true;
    } else if (current != null && fallback != null) {
      const [filled, changed] = fillObject(current as Record<string, unknown>, fallback as Record<string, unknown>);
      targetLayers[key] = filled as JejuNow["layers"][LayerKey];
      used ||= changed;
    }
  }
  const observations = live.observations && demo.observations ? { ...live.observations } : live.observations ?? demo.observations;
  if (observations !== live.observations) used = true;
  if (live.observations && demo.observations) {
    const targetObservations = observations as Record<string, unknown>;
    const demoObservations = demo.observations as Record<string, unknown>;
    for (const key of Object.keys(demo.observations) as (keyof NonNullable<JejuNow["observations"]>)[]) {
      if (observations && targetObservations[key] == null && demoObservations[key] != null) {
        targetObservations[key] = demoObservations[key];
        used = true;
      }
    }
  }
  const warnings = live.jeju_warnings ?? demo.jeju_warnings;
  if (warnings !== live.jeju_warnings) used = true;
  return used ? { ...live, layers, observations, jeju_warnings: warnings, demo: demo.demo } : live;
}
