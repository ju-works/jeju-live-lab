// 제주 탐구 친구 12명: 기존 10종 ID를 유지하고 별이·한라를 추가했어요. 표시 이름만 공식 기준표에 맞춥니다.
// 작은 안내 그림은 얼굴 WebP, 큰 활동 그림은 기존 전신 PNG를 써요.
// 이름은 그림에 넣지 않고 화면 글씨(Gmarket Sans)로 보여 줘요.
// 말풍선은 2줄까지(유아·저학년이 읽어 주기로 들어도 짧게).
export type CrewId = "lighthouse" | "sprout" | "camellia" | "cosmos" | "droplet" | "sumbi" | "sallang" | "gyul" | "banjjak" | "doldol" | "byeori" | "hallasan";
export type Crew = { id: CrewId; name: string; role: string; img: string; href: string; color: string; lines: [string, string] };

export const CREW: Record<CrewId, Crew> = {
  // 새 마스코트 5종
  lighthouse: { id: "lighthouse", name: "말등대", role: "바다 · 해안 · 오늘의 제주 길잡이", img: "/crew/lighthouse.png", href: "/map", color: "#c8372d", lines: ["반짝반짝, 내가 길을 비춰 줄게!", "오늘 제주 바다는 어떤 모습일까?"] },
  sprout: { id: "sprout", name: "새싹", role: "한라산 · 오름 · 숲 · 자연 도감", img: "/crew/sprout.png", href: "/jeju", color: "#5a9a3c", lines: ["돋보기로 자세히 들여다보자!", "오름 숲에는 누가 살고 있을까?"] },
  camellia: { id: "camellia", name: "동백이", role: "계절 · 관찰 기록 · 나의 탐구 노트", img: "/crew/camellia.png", href: "/diary", color: "#c43d4b", lines: ["본 것을 쓱쓱 적어 두자!", "어제랑 오늘, 무엇이 달라졌을까?"] },
  cosmos: { id: "cosmos", name: "우주", role: "밤하늘 · 천문 · 오늘의 도전", img: "/crew/cosmos.png", href: "/missions", color: "#3b4296", lines: ["망원경으로 밤하늘을 보자!", "오늘 밤 우주 집이 지나갈까?"] },
  droplet: { id: "droplet", name: "물방울", role: "에너지 · 바이오 · 미래 연구소", img: "/crew/droplet.png", href: "/labs", color: "#2f86c9", lines: ["물 한 방울에도 과학이 있어!", "바람과 물로 무엇을 만들까?"] },
  // 기존 5인방
  sumbi: { id: "sumbi", name: "숨비", role: "바다 · 물때 · 용천수", img: "/crew/sumbi.png", href: "/jeju", color: "#2b7bb9", lines: ["바닷물이 쑥 들어왔다 쏙 나가요!", "지금은 밀물일까, 썰물일까?"] },
  sallang: { id: "sallang", name: "살랑", role: "바람 · 에너지 · 풍차", img: "/crew/sallang.png", href: "/play/windmill", color: "#3a9bd5", lines: ["후~ 바람 친구가 놀러 왔어!", "오늘은 살랑살랑일까, 쌩쌩일까?"] },
  gyul: { id: "gyul", name: "뀰", role: "대표 안내 · 나의 탐구 노트", img: "/crew/gyul.png", href: "/diary", color: "#e8621a", lines: ["안녕! 오늘 제주는 어때?", "같이 보고, 적고, 놀라 보자!"] },
  banjjak: { id: "banjjak", name: "누리", role: "우주 집 · 밤하늘 · 별 · 달", img: "/crew/banjjak.png", href: "/play/iss", color: "#5560c8", lines: ["저 위에 우주 집이 날아가!", "오늘 밤 달님은 어떤 모양일까?"] },
  doldol: { id: "doldol", name: "돌돌", role: "한라산 · 오름 · 높이", img: "/crew/doldol.png", href: "/labs", color: "#5d5d66", lines: ["영차영차, 높이 올라가 보자!", "한라산 꼭대기는 더 추울까?"] },
  byeori: { id: "byeori", name: "별이", role: "별 · 밤하늘 · 우주 관찰", img: "/crew/byeori.png", href: "/play/iss", color: "#e4b51b", lines: ["별이 반짝반짝 빛나!", "오늘 밤 하늘을 살펴볼까?"] },
  hallasan: { id: "hallasan", name: "한라", role: "한라산 · 오름 · 제주 자연", img: "/crew/hallasan.png", href: "/jeju", color: "#5a9a3c", lines: ["한라산 꼭대기를 살펴보자!", "높이가 달라지면 무엇이 달라질까?"] },
};
/** 새 마스코트 5종(주제별 기본 안내) */
export const NEW_CREW: CrewId[] = ["lighthouse", "sprout", "camellia", "cosmos", "droplet"];
/** 친구 고르기 순서: 새 5종 먼저, 그다음 5인방(좌우로 넘겨 골라요) */
export const CREW_ORDER: CrewId[] = ["gyul", "lighthouse", "camellia", "sprout", "sallang", "droplet", "sumbi", "doldol", "hallasan", "cosmos", "banjjak", "byeori"];
export const randomCrewId = (): CrewId => CREW_ORDER[Math.floor(Math.random() * CREW_ORDER.length)];

/** 오늘 제주 이야기 주제 → 안내하는 친구 */
export const CREW_OF_TOPIC: Record<string, CrewId> = {
  wind: "sallang", sky: "sallang", temp: "sallang", rain: "sallang",
  sun: "cosmos", daylight: "cosmos",
  mountain: "sprout",
  tide: "lighthouse", seaTemp: "lighthouse",
  moon: "cosmos", iss: "cosmos",
};

/** 고른 탐구 친구(이 기기에만). 홈의 '누구랑 탐구할까?'와 프로필 얼굴이 같이 바뀌어요. */
const MATE_KEY = "jejulivelab.mate.v1";
export const PROFILE_KEY = "jeju_live_lab_profile";
export const MATE_NAME_KEY = "jejulivelab.mateName.v1";
/** 처음 쓰는 기기의 기본 친구: 대표 안내 친구 우주 */
export const DEFAULT_MATE: CrewId = "cosmos";
export const MATE_CHANGE = "jejulivelab:mate-change";
let unsavedMate: CrewId | null = null;
export function loadMate(): CrewId {
  try {
    const profile = JSON.parse(window.localStorage.getItem(PROFILE_KEY) || "null") as { crewId?: string } | null;
    if (profile?.crewId && Object.prototype.hasOwnProperty.call(CREW, profile.crewId)) return profile.crewId as CrewId;
    const v = window.localStorage.getItem(MATE_KEY);
    if (v && Object.prototype.hasOwnProperty.call(CREW, v)) return unsavedMate ?? (v as CrewId);
    const initial = unsavedMate ?? DEFAULT_MATE;
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify({ crewId: initial, nickname: CREW[initial].name }));
    window.localStorage.setItem(MATE_NAME_KEY, CREW[initial].name);
    return initial;
  } catch {
    return unsavedMate ?? DEFAULT_MATE;
  }
}
export function saveMate(id: CrewId) {
  const previousMate = loadMate();
  try {
    window.localStorage.setItem(MATE_KEY, id);
    const profile = (JSON.parse(window.localStorage.getItem(PROFILE_KEY) || "{}") || {}) as Record<string, unknown>;
    const profileName = typeof profile.nickname === "string" && profile.nickname ? profile.nickname : window.localStorage.getItem(MATE_NAME_KEY);
    const usesMateName = !profileName || profileName === "탐험가" || profileName === CREW[previousMate].name;
    const updatedProfile: Record<string, unknown> = { ...profile, crewId: id };
    if (usesMateName) {
      updatedProfile.nickname = CREW[id].name;
      window.localStorage.setItem(MATE_NAME_KEY, CREW[id].name);
    }
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(updatedProfile));
    unsavedMate = null;
  } catch {
    unsavedMate = id;
  }
  window.dispatchEvent(new Event(MATE_CHANGE));
}

/** 공식 시트에서 분리한 탐구 친구 얼굴. */
export const faceImg = (id: CrewId) => `/crew/face-${id}.webp`;
export const FACE_IMG = "h-full w-full object-contain";

/** 제주 자연 도감 장 → 안내하는 친구 */
export const CREW_OF_CHAPTER: Record<string, CrewId> = {
  "haenyeo-tide": "lighthouse", // 바다 · 해안
  "basalt-holes": "camellia", "stone-wall": "camellia", // 관찰 · 기록
  oreum: "sprout", gotjawal: "sprout", "korean-fir": "sprout", // 한라산 · 오름 · 숲
  "iss-over-jeju": "cosmos", "small-satellite": "cosmos", canopus: "cosmos", // 밤하늘 · 우주
  "offshore-wind": "droplet", "solar-island": "droplet", "spring-water": "droplet", // 에너지 · 물 · 바이오
};

/** 도전 그림 이름(e01-…) → 친구: 바람·햇빛·기온은 살랑, 낮의 길이·우주는 우주, 한라산은 새싹, 바다는 등대 */
export function crewOfMission(name: string): CrewId {
  if (name.startsWith("e07")) return "cosmos";
  if (name.startsWith("s")) return "cosmos";
  if (name.startsWith("l01")) return "sprout";
  if (name.startsWith("l02")) return "lighthouse";
  if (name.startsWith("e") || name.startsWith("b")) return "sallang";
  return "cosmos";
}

export const CREW_OF_LAB = { energy: "sallang", space: "cosmos", earth: "doldol", bio: "droplet" } as const;

export const crewImg = (id: CrewId) => `/crew/${id}.png`;
