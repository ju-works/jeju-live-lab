// 제주 탐구 5인방: 단체 그림에서 한 명씩 떼어 낸 전신 그림(배경 투명, public/crew/*.png)과 맡은 주제.
// 이름은 그림에 넣지 않고 화면 글씨(Gmarket Sans)로 보여 줘요.
// 말풍선은 2줄까지(유아·저학년이 읽어 주기로 들어도 짧게).
export type CrewId = "sumbi" | "sallang" | "gyul" | "banjjak" | "doldol";
export type Crew = { id: CrewId; name: string; role: string; img: string; href: string; color: string; lines: [string, string] };

export const CREW: Record<CrewId, Crew> = {
  sumbi: { id: "sumbi", name: "숨비", role: "바다 · 물때 · 용천수", img: "/crew/sumbi.png", href: "/jeju", color: "#2b7bb9", lines: ["바닷물이 쑥 들어왔다 쏙 나가요!", "지금은 밀물일까, 썰물일까?"] },
  sallang: { id: "sallang", name: "살랑", role: "바람 · 에너지 · 풍차", img: "/crew/sallang.png", href: "/play/windmill", color: "#3a9bd5", lines: ["후~ 바람 친구가 놀러 왔어!", "오늘은 살랑살랑일까, 쌩쌩일까?"] },
  gyul: { id: "gyul", name: "뀰", role: "대표 안내 · 나의 탐구 노트", img: "/crew/gyul.png", href: "/diary", color: "#e8621a", lines: ["안녕! 오늘 제주는 어때?", "같이 보고, 적고, 놀라 보자!"] },
  banjjak: { id: "banjjak", name: "반짝", role: "우주 집 · 밤하늘 · 별 · 달", img: "/crew/banjjak.png", href: "/play/iss", color: "#5560c8", lines: ["저 위에 우주 집이 날아가!", "오늘 밤 달님은 어떤 모양일까?"] },
  doldol: { id: "doldol", name: "돌돌", role: "한라산 · 오름 · 높이", img: "/crew/doldol.png", href: "/labs", color: "#5d5d66", lines: ["영차영차, 높이 올라가 보자!", "한라산 꼭대기는 더 추울까?"] },
};
export const CREW_ORDER: CrewId[] = ["sumbi", "sallang", "gyul", "banjjak", "doldol"];

/** 오늘 제주 이야기 주제 → 안내하는 친구 */
export const CREW_OF_TOPIC: Record<string, CrewId> = {
  wind: "sallang", sky: "sallang", temp: "sallang", rain: "sallang",
  sun: "banjjak", daylight: "banjjak",
  mountain: "doldol",
  tide: "sumbi", seaTemp: "sumbi",
  moon: "banjjak", iss: "banjjak",
};

/** 고른 탐구 친구(이 기기에만). 홈의 '누구랑 탐구할까?'와 프로필 얼굴이 같이 바뀌어요. */
const MATE_KEY = "jejulivelab.mate.v1";
export function loadMate(): CrewId {
  try {
    const v = window.localStorage.getItem(MATE_KEY);
    return v && v in CREW ? (v as CrewId) : "gyul";
  } catch {
    return "gyul";
  }
}
export function saveMate(id: CrewId) {
  try {
    window.localStorage.setItem(MATE_KEY, id);
  } catch {
    /* 저장 못 해도 화면은 그대로 */
  }
}

/** 얼굴 아이콘 전용 그림(수모 · 머리만, 투명 배경, public/crew/face-*.png). 원형 슬롯에는 이것만 써요(전신 그림 X). */
export const faceImg = (id: CrewId) => `/crew/face-${id}.png`;
export const FACE_IMG = "h-full w-full object-contain";

/** 제주 자연 도감 장 → 안내하는 친구 */
export const CREW_OF_CHAPTER: Record<string, CrewId> = {
  "haenyeo-tide": "sumbi", "spring-water": "sumbi",
  "offshore-wind": "sallang", "solar-island": "sallang",
  "iss-over-jeju": "banjjak", "small-satellite": "banjjak", canopus: "banjjak",
  oreum: "doldol", "korean-fir": "doldol", "basalt-holes": "doldol", gotjawal: "doldol", "stone-wall": "doldol",
};

/** 도전 그림 이름(e01-…) → 친구: 바람·햇빛·기온은 살랑, 낮의 길이·우주는 반짝, 한라산은 돌돌, 바다는 숨비 */
export function crewOfMission(name: string): CrewId {
  if (name.startsWith("e07")) return "banjjak";
  if (name.startsWith("s")) return "banjjak";
  if (name.startsWith("l01")) return "doldol";
  if (name.startsWith("l02")) return "sumbi";
  if (name.startsWith("e") || name.startsWith("b")) return "sallang";
  return "gyul";
}

export const crewImg = (id: CrewId) => `/crew/${id}.png`;
