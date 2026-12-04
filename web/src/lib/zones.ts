// 3D 제주 누르기 → 시점 → 3대 성장엔진(에너지 · 우주 · 바이오) 잇기.
// 누른 곳을 바다 · 땅 · 한라산 꼭대기로 나누고, 엔진을 고르면 이미 있는 시점(VIEWPOINTS)과 데이터 겹으로 날아가요.
// 지도(/map)와 앱 웹뷰(/embed/jeju3d)가 같은 표를 써서 똑같이 움직여요.
import type { CrewId } from "@/data/crew";
import type { Lab } from "@/data/missions";
import type { ViewpointId } from "@/lib/scene";
import type { LayerId } from "@/lib/timeline";

export type Zone = "sea" | "land" | "hallasan";
export type Engine = "energy" | "space" | "bio";

/** 이 높이(m) 이상을 '한라산 꼭대기'로 봐요(백록담 1,947m, 구상나무 숲이 약 1,400m 위부터). */
export const SUMMIT_M = 1400;

/** 누른 곳 높이(m) → 구역. 0m 이하(바다 표면 · 해저)는 바다. */
export function zoneOf(meters: number): Zone {
  if (!(meters > 0)) return "sea";
  return meters >= SUMMIT_M ? "hallasan" : "land";
}

export const ZONES: Record<Zone, { label: string; crew: CrewId; lines: [string, string]; engines: Engine[] }> = {
  sea: { label: "바다 시점", crew: "lighthouse", lines: ["바다에 풍덩! 바닷바람이 세지?", "바다 위 풍차, 어떤 엔진일까?"], engines: ["energy", "bio", "space"] },
  land: { label: "땅 시점", crew: "sprout", lines: ["땅에 내려왔어! 햇빛이 반짝반짝.", "숲과 들판에서 무엇을 찾을까?"], engines: ["energy", "bio", "space"] },
  hallasan: { label: "한라산 꼭대기 시점", crew: "sprout", lines: ["한라산 꼭대기다! 바람이 차가워.", "하늘이랑 제일 가까운 곳이야!"], engines: ["space", "bio", "energy"] },
};

/** 엔진 → 날아갈 시점 · 데이터 겹 · 연구소. 기존 주제(바람=오름+바람 겹, 우주=우주 시점, 한라산=높이별 기온)와 같은 짝을 써요. */
export const ENGINES: Record<Engine, { label: string; view: ViewpointId; layer: LayerId; lab: Lab; crew: CrewId; hint: string }> = {
  energy: { label: "에너지", view: "oreum", layer: "wind", lab: "energy", crew: "sallang", hint: "바람 화살표 · 풍력" },
  space: { label: "우주", view: "space", layer: "base", lab: "space", crew: "cosmos", hint: "우주 집 · 위성" },
  bio: { label: "바이오", view: "oreum", layer: "temp", lab: "bio", crew: "droplet", hint: "높이별 기온 · 숲" },
};
export const ENGINE_ORDER: Engine[] = ["energy", "space", "bio"];

/** 구역에서 바로 쓸 시점(땅은 누른 자리로 날아가서 시점 단추는 그대로) */
export const zoneView = (z: Zone): ViewpointId | null => (z === "land" ? null : z);
