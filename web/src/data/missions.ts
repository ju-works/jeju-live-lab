import { crewImg, crewOfMission } from "@/data/crew";
// 탐구 미션 카드 — 샘플 20개 (2026-12-01, 버전 0).
//
// 공공데이터포털에는 "학습 활동" 자체를 담은 데이터가 없어서, 활동 내용은 직접 쓴 샘플입니다.
// 대신 각 미션의 정답은 지어내지 않고, 서버 /now 의 실제 관측값(answerFrom)으로 그날그날 정해집니다(lib/missions.ts).
// 그림은 api/tools/make_mission_art.py 로 직접 그린 것(CC0, web/public/missions/LICENSE.txt).

export type Lab = "energy" | "space" | "earth" | "bio";
export type Age = "유치원" | "1~2학년" | "3~4학년" | "5학년";
export type Kind = "놀이" | "관찰" | "예측" | "실험" | "이야기";

/** 정답을 정하는 실제 데이터. lib/missions.ts 의 liveAnswer 가 이 이름으로 계산합니다. */
export type AnswerFrom =
  | "windFriend"
  | "turbineSpinning"
  | "windDirection"
  | "windSpeed"
  | "daylight"
  | "skyCover"
  | "issDistance"
  | "issSpeedPerSecond"
  | "moonShape"
  | "moonrise"
  | "starsTonight"
  | "hallasanGap"
  | "tideTrend"
  | "sunHigh"
  | "none";

export type Mission = {
  id: string;
  lab: Lab;
  title: string;
  ages: Age[];
  kind: Kind;
  minutes: number;
  /** 아이에게 던지는 질문(예측하기). */
  question: string;
  /** 어떻게 확인하는지. */
  howToCheck: string;
  answerFrom: AnswerFrom;
  /** 확인한 뒤 붙여 주는 이론의 이름(이론은 나중에). */
  theory: string;
  /** 미래 연결 한 줄. */
  futureLink: string;
  career: string;
  image: string;
  sample: true;
};

// 그림: 주제를 맡은 5인방 친구 전신(투명 PNG)
const img = (name: string) => crewImg(crewOfMission(name));

export const MISSIONS: Mission[] = [
  // ---- 에너지 연구소 (8) ----
  {
    id: "e01", lab: "energy", title: "오늘 바람 친구는 어떤 표정?", ages: ["유치원", "1~2학년"], kind: "관찰", minutes: 5,
    question: "오늘 바람 친구는 살랑살랑일까, 쌩쌩일까?",
    howToCheck: "제주시 실제 풍속으로 바람 친구 표정을 확인해요.", answerFrom: "windFriend",
    theory: "바람의 세기(풍속)", futureLink: "바람의 세기를 재는 일은 풍력발전소의 첫걸음이에요.", career: "기상 관측원",
    image: img("e01-wind-friend"), sample: true,
  },
  {
    id: "e02", lab: "energy", title: "후~ 불어서 풍차 돌리기", ages: ["유치원", "1~2학년"], kind: "놀이", minutes: 5,
    question: "내 입김과 오늘 제주 바람, 누가 풍차를 더 빨리 돌릴까?",
    howToCheck: "마이크에 입김을 불어 화면 풍차를 돌리고, 실제 바람으로 도는 풍차와 비교해요.", answerFrom: "windSpeed",
    theory: "바람이 일을 해요(에너지)", futureLink: "제주 바다와 들판의 풍차가 바람으로 전기를 만들어요.", career: "풍력 엔지니어",
    image: img("e02-blow-pinwheel"), sample: true,
  },
  {
    id: "e03", lab: "energy", title: "풍차는 지금 돌고 있을까?", ages: ["1~2학년", "3~4학년"], kind: "예측", minutes: 7,
    question: "지금 제주의 풍차는 돌고 있을까, 멈춰 있을까?",
    howToCheck: "풍차는 보통 바람이 초속 3m보다 세면 돌기 시작해요. 실제 풍속과 비교해요.", answerFrom: "turbineSpinning",
    theory: "시동 풍속", futureLink: "풍력 엔지니어는 바람이 약한 날도 전기를 만들 방법을 연구해요.", career: "풍력 엔지니어",
    image: img("e03-turbine-spinning"), sample: true,
  },
  {
    id: "e04", lab: "energy", title: "바람은 어디서 불어올까?", ages: ["3~4학년"], kind: "관찰", minutes: 10,
    question: "오늘 바람은 바다 쪽에서 올까, 한라산 쪽에서 올까?",
    howToCheck: "기상청 풍향(바람이 불어오는 쪽)을 16방위로 읽어요.", answerFrom: "windDirection",
    theory: "풍향과 16방위", futureLink: "풍차는 바람이 가장 많이 불어오는 쪽을 바라보도록 세워요.", career: "풍력단지 설계자",
    image: img("e04-wind-direction"), sample: true,
  },
  {
    id: "e05", lab: "energy", title: "1시간 뒤 바람 세기 맞히기", ages: ["3~4학년", "5학년"], kind: "예측", minutes: 10,
    question: "1시간 뒤 제주시 바람은 지금보다 셀까, 약할까?",
    howToCheck: "예측을 적어 두고 1시간 뒤 실제 관측값으로 채점해요(자연이 채점).", answerFrom: "windSpeed",
    theory: "관측과 예측", futureLink: "발전소는 바람을 미리 예측해서 전기를 얼마나 만들지 계획해요.", career: "에너지 예측 분석가",
    image: img("e05-next-hour-wind"), sample: true,
  },
  {
    id: "e06", lab: "energy", title: "바람이 2배면 전기는 몇 배?", ages: ["5학년"], kind: "실험", minutes: 15,
    question: "바람이 2배로 세지면 풍차가 만드는 전기도 2배일까?",
    howToCheck: "실험실에서 오늘 풍속을 2배로 바꿔 계산해 봐요. 정답은 약 8배(세제곱)예요.", answerFrom: "windSpeed",
    theory: "바람 에너지는 풍속의 세제곱", futureLink: "그래서 바람이 센 바닷가와 오름에 풍차를 세워요.", career: "풍력 엔지니어",
    image: img("e06-double-wind"), sample: true,
  },
  {
    id: "e07", lab: "energy", title: "오늘 해는 몇 시간 떠 있을까?", ages: ["3~4학년"], kind: "관찰", minutes: 8,
    question: "오늘 제주에 해가 떠 있는 시간은 몇 시간일까?",
    howToCheck: "천문연구원의 해 뜨는 시각과 지는 시각으로 계산해요.", answerFrom: "daylight",
    theory: "낮의 길이와 계절", futureLink: "태양광 발전은 해가 떠 있는 동안만 전기를 만들어요.", career: "태양광 발전 기술자",
    image: img("e07-daylight-hours"), sample: true,
  },
  {
    id: "e08", lab: "energy", title: "구름이 햇빛을 가리면?", ages: ["3~4학년", "5학년"], kind: "예측", minutes: 10,
    question: "지금 하늘이면 태양광 패널이 전기를 많이 만들까?",
    howToCheck: "기상청 하늘 상태(맑음·구름많음·흐림)로 확인해요.", answerFrom: "skyCover",
    theory: "구름과 햇빛의 양", futureLink: "위성으로 구름을 보면 태양광 발전량을 미리 알 수 있어요.", career: "위성 데이터 분석가",
    image: img("e08-cloud-solar"), sample: true,
  },
  // ---- 우주 연구소 (8) ----
  {
    id: "s01", lab: "space", title: "우주 집을 찾아라", ages: ["유치원", "1~2학년"], kind: "놀이", minutes: 5,
    question: "하늘에 사람이 사는 집이 있대! 지금 제주 하늘 위에 있을까?",
    howToCheck: "우주정거장의 실시간 위치로 제주 하늘 위에 있는지 확인해요.", answerFrom: "issDistance",
    theory: "인공위성과 국제우주정거장(ISS)", futureLink: "제주에서도 인공위성을 만들고 있어요.", career: "위성 개발자",
    image: img("s01-find-iss"), sample: true,
  },
  {
    id: "s02", lab: "space", title: "우주 집은 제주에서 얼마나 멀까?", ages: ["3~4학년"], kind: "관찰", minutes: 8,
    question: "지금 우주 집은 제주에서 몇 km 떨어져 있을까?",
    howToCheck: "우주정거장 위치와 제주 사이 거리를 계산해요.", answerFrom: "issDistance",
    theory: "위도와 경도", futureLink: "위성을 지상에서 따라가는 일을 '관제'라고 해요.", career: "위성 관제사",
    image: img("s02-iss-where"), sample: true,
  },
  {
    id: "s03", lab: "space", title: "우주 집은 1초에 몇 km?", ages: ["5학년"], kind: "실험", minutes: 12,
    question: "우주 집은 1초에 몇 km를 갈까? 제주 한 바퀴(약 180km)는 몇 초 걸릴까?",
    howToCheck: "실시간 속력(시속)을 3,600으로 나눠 초속을 구해요.", answerFrom: "issSpeedPerSecond",
    theory: "속력 = 거리 ÷ 시간", futureLink: "위성은 이 빠르기로 지구를 돌며 사진을 찍어요.", career: "우주 궤도 설계자",
    image: img("s03-iss-speed"), sample: true,
  },
  {
    id: "s04", lab: "space", title: "오늘 달은 어떤 모양?", ages: ["유치원", "1~2학년"], kind: "관찰", minutes: 5,
    question: "오늘 달은 동그랄까, 반쪽일까, 손톱 모양일까?",
    howToCheck: "천문연구원의 달 나이로 오늘 달 모양을 확인해요.", answerFrom: "moonShape",
    theory: "달의 위상", futureLink: "천문학자는 달과 별을 관측해서 우주를 연구해요.", career: "천문학자",
    image: img("s04-moon-shape"), sample: true,
  },
  {
    id: "s05", lab: "space", title: "달은 몇 시에 뜰까?", ages: ["3~4학년"], kind: "예측", minutes: 8,
    question: "오늘 달은 저녁에 뜰까, 낮에 뜰까?",
    howToCheck: "천문연구원의 달 뜨는 시각으로 확인해요. 뜨지 않는 날도 있어요.", answerFrom: "moonrise",
    theory: "달이 뜨는 시각은 매일 약 50분씩 늦어져요", futureLink: "달의 움직임을 계산해 밀물·썰물도 예측해요.", career: "해양 과학자",
    image: img("s05-moonrise"), sample: true,
  },
  {
    id: "s06", lab: "space", title: "오늘 밤 별이 보일까?", ages: ["1~2학년", "3~4학년"], kind: "예측", minutes: 7,
    question: "오늘 해가 진 뒤, 별을 볼 수 있을까?",
    howToCheck: "해 지는 시각과 하늘 상태(구름)로 확인해요.", answerFrom: "starsTonight",
    theory: "구름과 관측 조건", futureLink: "천문대는 구름이 적고 불빛이 없는 곳에 지어요.", career: "천문대 연구원",
    image: img("s06-stars-after-sunset"), sample: true,
  },
  {
    id: "s07", lab: "space", title: "우주 집은 왜 떨어지지 않을까?", ages: ["5학년"], kind: "이야기", minutes: 12,
    question: "우주 집은 하늘에 떠 있는데, 왜 땅으로 떨어지지 않을까?",
    howToCheck: "엄청 빠르게 옆으로 날아가서 떨어지는 만큼 지구가 둥글게 휘어 나가요. 실제 속력으로 확인해요.", answerFrom: "issSpeedPerSecond",
    theory: "궤도 운동", futureLink: "로켓은 위성이 이 빠르기를 얻도록 쏘아 올려요.", career: "발사체 엔지니어",
    image: img("s07-why-not-fall"), sample: true,
  },
  {
    id: "s08", lab: "space", title: "한라산 꼭대기는 우주에 가까울까?", ages: ["3~4학년"], kind: "실험", minutes: 10,
    question: "한라산 꼭대기(약 2km)와 우주 집(약 400km), 몇 배 차이일까?",
    howToCheck: "실시간 우주정거장 높이를 한라산 높이로 나눠 봐요.", answerFrom: "issDistance",
    theory: "높이와 비율", futureLink: "높은 곳에서 볼수록 더 넓게 볼 수 있어서 위성은 높이 떠 있어요.", career: "위성 데이터 분석가",
    image: img("s08-hallasan-vs-space"), sample: true,
  },
  // ---- 바다 · 한라산 (2) ----
  {
    id: "l01", lab: "earth", title: "한라산은 몇 ℃ 더 추울까?", ages: ["3~4학년", "5학년"], kind: "예측", minutes: 10,
    question: "제주시가 지금 ○℃라면, 한라산 정상 부근은 몇 ℃일까?",
    howToCheck: "제주시 칸과 한라산 칸의 실제 기온 차이를 비교해요.", answerFrom: "hallasanGap",
    theory: "높이 올라갈수록 기온이 내려가요", futureLink: "풍차를 높은 곳에 세우면 바람은 세지만 추위와 눈도 생각해야 해요.", career: "기상 연구원",
    image: img("l01-hallasan-colder"), sample: true,
  },
  {
    id: "l02", lab: "earth", title: "바닷물은 들어올까, 나갈까?", ages: ["1~2학년", "3~4학년"], kind: "관찰", minutes: 7,
    question: "지금 제주 바다는 밀물일까, 썰물일까?",
    howToCheck: "국립해양조사원의 실측 조위와 다음 시간 예측으로 확인해요.", answerFrom: "tideTrend",
    theory: "밀물과 썰물(조석)", futureLink: "밀물·썰물의 힘으로 전기를 만드는 조력 발전도 있어요.", career: "해양 에너지 연구원",
    image: img("l02-tide-in-out"), sample: true,
  },
  // ---- 바이오 (가볍게, 2) ----
  {
    id: "b01", lab: "bio", title: "해님이 센 날엔 모자 쓰기", ages: ["유치원", "1~2학년"], kind: "놀이", minutes: 5,
    question: "지금 해님은 높이 떠 있을까? 모자가 필요할까?",
    howToCheck: "자외선 자료는 아직 신청 전이라, 지금은 해의 높이와 하늘 상태로 확인해요.", answerFrom: "sunHigh",
    theory: "햇빛 속의 자외선", futureLink: "제주 식물이 강한 햇빛을 견디는 힘을 연구하는 사람들이 있어요.", career: "식물 자원 연구원",
    image: img("b01-sun-hat"), sample: true,
  },
  {
    id: "b02", lab: "bio", title: "식물도 햇빛에서 자기를 지켜요", ages: ["1~2학년", "3~4학년"], kind: "관찰", minutes: 10,
    question: "햇빛을 많이 받는 잎과 그늘의 잎은 무엇이 다를까?",
    howToCheck: "학교나 집 근처 식물의 잎 색과 두께를 비교해 관찰 노트에 적어요(실시간 데이터 없음).", answerFrom: "none",
    theory: "식물의 적응", futureLink: "제주의 동백·녹차 같은 식물의 힘을 건강 재료로 연구해요.", career: "식물 자원 연구원",
    image: img("b02-plant-shield"), sample: true,
  },
];
