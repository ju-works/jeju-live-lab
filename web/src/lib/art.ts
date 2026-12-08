// 그림 카드 슬롯 — Claude 로 만든 그림을 끼우는 자리. 그림이 없으면 지금 그림(도감 svg)이나 이모지로 보여 줘요.
// 넣는 법: web/public/art/<슬롯>.webp + app/assets/art/<슬롯>.webp 에 파일을 두고 data/art.json 의 ready 에 슬롯 이름을 적기.
// 목록에 없는 파일은 부르지 않아서, 그림이 아직 없어도 404 가 나지 않아요.
import manifest from "@/data/art.json";
import { CHAPTERS } from "@/data/jeju";
import { SKY_CHOICES } from "@/lib/diary";

export type ArtKind = "chapter" | "wonder" | "note";
export const artSlot = (kind: ArtKind, id: string) => `${kind}-${id}`;

/** 그림 파일 주소. 아직 준비되지 않았으면 null. */
export function artSrc(slot: string, ready: readonly string[] = manifest.ready): string | null {
  return ready.includes(slot) ? `/art/${slot}.${manifest.ext}` : null;
}

/** 탐구 노트 그림 카드에 쓰는 하늘 · 놀이 이름(lib/diary 의 SKY_CHOICES · 놀이 기록과 같은 key). */
export const NOTE_SLOTS: string[] = [...SKY_CHOICES.map((s) => `sky-${s.key}`), "play-windmill", "play-iss"];

/** 만들 그림 전체 목록(Claude 에게 줄 목록 · 테스트용). */
export const ART_SLOTS: string[] = [
  ...CHAPTERS.map((c) => artSlot("chapter", c.id)),
  ...CHAPTERS.map((c) => artSlot("wonder", c.id)),
  ...NOTE_SLOTS.map((n) => artSlot("note", n)),
  ...["bio", "energy", "playground", "space", "diary"].map((id) => `banner-${id}`),
  ...["energy", "space", "earth", "bio"].map((id) => `banner-research-${id}`),
  ...["complete", "start"].map((id) => `challenge-${id}`),
  "challenge-sun-hat",
  ...["collection", "complete", "observe", "write"].map((id) => `diary-${id}`),
  ...["forest-humidity", "lab-energy", "moon-observation", "night-harbor", "weather-alert", "trip-weather", "catalog-energy-wind", "catalog-space-iss", "catalog-space-moon", "catalog-earth-tide", "catalog-earth-temp", "catalog-jeju-sea", "catalog-jeju-sky", "catalog-jeju-gotjawal", "catalog-jeju-oreum", "catalog-jeju-hallasan", "catalog-jeju-spring", "catalog-bio-uv", "catalog-bio-care", "catalog-challenge-energy", "catalog-challenge-bio", "catalog-challenge-earth", "catalog-challenge-space", "catalog-energy-sun", "catalog-play-windmill", "catalog-play-iss", "catalog-play-sky", "catalog-play-water", "catalog-play-pair", "catalog-play-bio", "catalog-play-move", "catalog-play-tide", "catalog-teacher-outdoor", "catalog-teacher-observe", "catalog-teacher-predict", "catalog-teacher-family", "catalog-treasure-challenge", "catalog-treasure-note", "catalog-treasure-prediction", "catalog-treasure-streak"],
];
export const ART_EXT = manifest.ext;
export const ART_READY: readonly string[] = manifest.ready;

/** 1차 승인 이미지 중 자연 도감·궁금증·오늘의 한 장에서 주제가 맞는 경우만 재사용합니다. */
export const APPROVED_TOPIC_ART: Record<string, string> = {
  "haenyeo-tide": "chapter-haenyeo-tide",
  gotjawal: "forest-humidity",
  "offshore-wind": "lab-energy",
  "basalt-holes": "chapter-basalt-holes",
  "stone-wall": "chapter-stone-wall",
  "spring-water": "chapter-spring-water",
  oreum: "chapter-oreum",
  "solar-island": "chapter-solar-island",
  "korean-fir": "chapter-korean-fir",
  canopus: "night-harbor",
  "iss-over-jeju": "chapter-iss-over-jeju",
  "small-satellite": "moon-observation",
};
