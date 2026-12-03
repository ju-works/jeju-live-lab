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
  wind: "sallang", sky: "sallang", sun: "sallang", daylight: "sallang",
  temp: "gyul", rain: "gyul",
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

/** 원형 프로필: 전신 그림을 위(머리) 기준으로 키워 수모~턱만 꽉 차게. 친구마다 머리 크기 · 위치가 달라 값이 달라요(살랑은 바람개비만큼 내림). */
const FACE: Record<CrewId, { s: number; top: number }> = {
  sumbi: { s: 1.55, top: 0 },
  sallang: { s: 1.7, top: 0.12 },
  gyul: { s: 1.65, top: 0 },
  banjjak: { s: 1.55, top: 0 },
  doldol: { s: 1.6, top: 0 },
};
export const FACE_IMG = "h-full w-full object-contain object-top";
export const faceStyle = (id: CrewId) => ({ transformOrigin: "top center", transform: `translateY(${-FACE[id].top * FACE[id].s * 100}%) scale(${FACE[id].s})` });
