// 제주 자연 교과서 — 바다(0m)에서 우주까지, 제주에만 있는 자연·과학 이야기 12장 (2026-12-02, 버전 1).
//
// 원칙
// - 관광 안내가 아니라 "제주 자연에서 배우는 과학"입니다. 가 볼 곳·코스를 만들지 않고, 활동은 교실·집에서 합니다.
// - 제주 사실(jejuFacts)은 모두 출처(sources)가 있는 내용만 씁니다(2026-12-02 웹 검색으로 확인, 대부분 언론·학술 자료).
//   숫자는 "언제 기준"인지 함께 적습니다. 제출 전 공식 자료로 다시 확인하면 좋습니다.
// - 오늘 값(live)은 lib/jeju.ts 가 서버 /now 의 실제 값으로 계산합니다. 값이 없으면 보여 주지 않습니다.
// - 나이별 이야기(story)에는 오늘 숫자를 넣지 않습니다(오늘 숫자는 live 칸과 눈높이 문장 사전이 맡음).
import type { Lab } from "@/data/missions";

export type Layer = "space" | "sky" | "hallasan" | "midland" | "coast" | "sea";

export const LAYERS: { id: Layer; title: string; height: string; emoji: string }[] = [
  { id: "space", title: "우주", height: "400km ~", emoji: "🛰️" },
  { id: "sky", title: "밤하늘", height: "", emoji: "🌌" },
  { id: "hallasan", title: "한라산", height: "1,947m", emoji: "⛰️" },
  { id: "midland", title: "중산간", height: "약 200~600m", emoji: "🌳" },
  { id: "coast", title: "해안 마을", height: "약 0~100m", emoji: "🏘️" },
  { id: "sea", title: "바다", height: "0m", emoji: "🌊" },
];

/** 오늘 값과 잇는 방법. lib/jeju.ts 의 jejuLive 가 이 이름으로 계산합니다. */
export type LiveKey = "tideLow" | "seaWind" | "wallWind" | "rainNow" | "oreumSun" | "forestAir" | "solarSky" | "hallasanCold" | "southStar" | "issNow" | "none";

export type Source = { label: string; url: string };

export type Chapter = {
  id: string;
  no: number;
  layer: Layer;
  lab: Lab;
  emoji: string;
  title: string;
  /** 아이가 실제로 물어볼 법한 큰 질문(이 질문으로 시작합니다). */
  question: string;
  story: { k: string; g12: string; g34: string; g5: string };
  /** 확인한 제주 사실(출처 있음). */
  jejuFacts: string[];
  /** 교실·집에서 하는 짧은 활동. */
  activity: { title: string; minutes: number; steps: string[] };
  /** 이름 붙이기(이론). */
  science: string;
  future: string;
  career: string;
  live: LiveKey;
  /** 이어지는 화면. */
  related?: { href: string; label: string }[];
  sources: Source[];
};

export const CHAPTERS: Chapter[] = [
  {
    id: "haenyeo-tide",
    no: 1,
    layer: "sea",
    lab: "earth",
    emoji: "🤿",
    title: "해녀와 물때",
    question: "해녀 할머니들은 바닷물이 언제 빠지는지 어떻게 알까?",
    story: {
      k: "바닷물은 들어왔다 나갔다 숨을 쉬어요. 해녀는 바다가 숨 쉬는 때를 잘 알아요.",
      g12: "제주 해녀는 바닷물이 빠지고 들어오는 때(물때)를 보고 바다에 들어가요.",
      g34: "바닷물 높이는 하루에 대략 두 번씩 높아졌다 낮아져요. 해녀들은 이 물때를 오랫동안 몸으로 익혀 왔어요.",
      g5: "밀물과 썰물은 주로 달이 바닷물을 끌어당기는 힘 때문에 생겨요. 그래서 물때는 달의 모양과 함께 바뀌어요.",
    },
    jejuFacts: [
      "‘제주해녀문화’는 2016년 11월 유네스코 인류무형문화유산이 되었어요. 물질(잠수 장비 없이 바다에서 채취), 잠수굿, 해녀노래가 함께 담겨 있어요.",
    ],
    activity: {
      title: "오늘 물때 그래프 읽기",
      minutes: 10,
      steps: ["아래 ‘오늘 제주에서는’의 예측 물 높이를 봐요.", "물이 가장 낮은 시각과 가장 높은 시각을 찾아 적어요.", "두 시각 사이가 몇 시간인지 세어 봐요."],
    },
    science: "조석(밀물과 썰물)",
    future: "바닷물이 오가는 힘으로 전기를 만드는 조력발전도 연구되고 있어요.",
    career: "해양 과학자",
    live: "tideLow",
    sources: [
      { label: "부산일보 — 제주 해녀문화 유네스코 인류무형문화유산 등재 (2016-12-01)", url: "https://www.busan.com/view/busan/view.php?code=20161201000065" },
      { label: "국가기록원 — 기록으로 보는 해녀", url: "https://theme.archives.go.kr/next/koreaOfRecord/SeaLady.do" },
    ],
  },
  {
    id: "offshore-wind",
    no: 2,
    layer: "sea",
    lab: "energy",
    emoji: "🌬️",
    title: "바다 위의 풍차",
    question: "풍력발전기를 왜 바다 위에 세울까?",
    story: {
      k: "바다 위에도 커다란 바람개비가 있어요. 바닷바람을 받아 빙글빙글 돌아요.",
      g12: "제주 바다에는 바람으로 전기를 만드는 커다란 풍차가 서 있어요.",
      g34: "바다에는 바람을 막는 산이나 건물이 없어서 바람이 더 고르게 불어요. 그래서 바다 위에 풍력발전기를 세워요.",
      g5: "바다 위 풍력발전기는 땅 위보다 더 세고 고른 바람을 받을 수 있어요. 대신 바닷속에 튼튼한 기둥과 전선을 놓아야 해요.",
    },
    jejuFacts: [
      "제주 한경면 앞바다의 ‘탐라해상풍력’은 2017년 9월 상업 운전을 시작한 우리나라 첫 상업용 해상풍력단지예요(설비 용량 30MW).",
      "제주 행원에서는 1998년 우리나라 처음으로 상업 운전 풍력발전이 시작되었어요.",
    ],
    activity: {
      title: "바람 막힘 실험",
      minutes: 10,
      steps: ["바람개비 앞에 책을 세운 것과 안 세운 것을 준비해요.", "똑같이 부채질해서 어느 쪽이 더 잘 도는지 봐요.", "‘바다 위에는 막는 것이 없다’와 연결해 이야기해요."],
    },
    science: "바람 에너지와 지표 마찰",
    future: "제주는 바다 위 풍력발전을 더 늘리는 계획을 세우고 있어요.",
    career: "해상풍력 엔지니어",
    live: "seaWind",
    related: [{ href: "/play/windmill", label: "🌬️ 후~ 불어서 풍차 돌리기" }],
    sources: [
      { label: "전자신문 — 국내 최초 해상풍력 ‘탐라단지’ 르포 (2024-03-31)", url: "https://www.etnews.com/20240331000035" },
    ],
  },
  {
    id: "basalt-holes",
    no: 3,
    layer: "coast",
    lab: "earth",
    emoji: "🪨",
    title: "구멍 뚫린 까만 돌",
    question: "제주 돌에는 왜 구멍이 송송 뚫려 있을까?",
    story: {
      k: "제주에는 까맣고 구멍이 송송 난 돌이 많아요. 불처럼 뜨거운 용암이 식어서 생긴 돌이에요.",
      g12: "제주 돌은 화산에서 나온 뜨거운 용암이 식어서 만들어졌어요. 그래서 까맣고 구멍이 많아요.",
      g34: "용암 속에는 기체가 들어 있어요. 용암이 식는 동안 기체가 빠져나간 자리가 구멍으로 남아요. 이 돌을 현무암이라고 해요.",
      g5: "현무암의 구멍은 용암 속 기체가 빠져나간 자리예요. 구멍과 틈이 많아서 빗물이 땅속으로 잘 스며들어요. 그래서 제주에는 땅속 물이 많아요.",
    },
    jejuFacts: [
      "‘제주 화산섬과 용암동굴’(한라산 천연보호구역 · 성산일출봉 응회구 · 거문오름 용암동굴계)은 2007년 우리나라 첫 유네스코 세계자연유산이 되었어요.",
    ],
    activity: {
      title: "거품 구멍 만들기",
      minutes: 10,
      steps: ["찰흙(또는 밀가루 반죽)에 빨대로 바람을 불어 넣어요.", "굳힌 뒤 잘라서 구멍이 생긴 모습을 봐요.", "현무암 사진과 비교해요."],
    },
    science: "현무암과 기공",
    future: "화산 지형을 연구해 땅과 물을 지키는 지질학자가 있어요.",
    career: "지질학자",
    live: "none",
    sources: [
      { label: "대한민국 정책브리핑 — 제주 세계자연유산", url: "https://www.korea.kr/news/policyNewsView.do?newsId=148683698" },
      { label: "뉴시스 — 제주 화산섬 용암동굴 (2025-06-22)", url: "https://www.newsis.com/view/NISX20250622_0003222361" },
    ],
  },
  {
    id: "stone-wall",
    no: 4,
    layer: "coast",
    lab: "energy",
    emoji: "🧱",
    title: "바람이 지나가는 돌담",
    question: "바람이 센 제주에서 돌담은 왜 무너지지 않을까?",
    story: {
      k: "제주 돌담에는 작은 틈이 있어요. 바람이 틈으로 쏙쏙 지나가요.",
      g12: "제주 밭 둘레에는 돌을 쌓은 돌담이 있어요. 돌 사이 틈으로 바람이 빠져나가요.",
      g34: "돌담의 틈으로 바람 일부가 빠져나가서 담을 미는 힘이 줄어요. 그래서 센 바람에도 잘 버텨요.",
      g5: "꽉 막힌 벽은 바람을 모두 받지만, 틈이 있는 돌담은 바람 일부를 흘려보내요. 담 뒤 밭에는 바람이 약해져서 흙과 작물이 덜 날아가요.",
    },
    jejuFacts: [
      "‘제주 밭담’은 2013년 국가중요농업유산, 2014년 유엔식량농업기구(FAO) 세계중요농업유산이 되었어요.",
    ],
    activity: {
      title: "구멍 벽 부채 실험",
      minutes: 15,
      steps: ["두꺼운 종이 두 장을 세워요. 한 장에만 구멍을 여러 개 뚫어요.", "같은 세기로 부채질해서 어느 종이가 더 잘 넘어지는지 봐요.", "종이 뒤에 휴지 조각을 두고 바람이 얼마나 약해지는지도 봐요."],
    },
    science: "바람막이(방풍)와 바람의 힘",
    future: "바람을 줄이고 흘려보내는 원리는 건물과 풍력단지를 설계할 때도 써요.",
    career: "건축 공학자",
    live: "wallWind",
    sources: [
      { label: "농촌진흥청 웹진 — 국가중요농업유산 제2호 제주 밭담", url: "https://www.rda.go.kr/webzine/2020/03/sub3-4.html" },
      { label: "FAO — Global recognition for traditional farming systems in China, Iran and South Korea", url: "https://www.fao.org/newsroom/detail/Global-recognition-for-traditional-farming-systems-in-China-Iran-and-South-Korea/en" },
    ],
  },
  {
    id: "spring-water",
    no: 5,
    layer: "coast",
    lab: "earth",
    emoji: "💧",
    title: "땅에서 솟는 물",
    question: "제주에 내린 비는 다 어디로 갈까?",
    story: {
      k: "제주에 비가 오면 빗물이 땅속으로 쏙 숨어요. 그리고 바닷가에서 퐁퐁 솟아나요.",
      g12: "제주에 내린 비는 구멍 많은 돌 사이로 땅속에 스며들어요. 그 물이 바닷가에서 다시 솟아나요.",
      g34: "빗물은 땅속을 따라 천천히 흘러 바다 가까운 곳에서 솟아나요. 이렇게 솟는 물을 용천수라고 해요.",
      g5: "제주 땅속 물(지하수)은 거의 모두 빗물에서 와요. 현무암 틈으로 빠르게 스며들기 때문이에요. 제주 사람들은 이 땅속 물을 대부분의 생활용수로 써요.",
    },
    jejuFacts: [
      "제주 지하수는 투수성이 큰 현무암 지층으로 빗물이 빠르게 스며들어 생기며, 거의 대부분 강수에 기대고 있다는 연구가 있어요.",
      "용천수는 한라산에 내린 빗물이 땅 밑을 따라 내려와 해안에서 솟는 물이에요.",
    ],
    activity: {
      title: "흙과 자갈의 물 빠짐 비교",
      minutes: 15,
      steps: ["컵 두 개에 흙과 자갈을 따로 담아요(바닥에 구멍).", "같은 양의 물을 붓고 아래로 빠지는 빠르기를 비교해요.", "구멍 많은 현무암은 어느 쪽과 비슷할지 예측해요."],
    },
    science: "물의 순환과 지하수",
    future: "깨끗한 땅속 물을 지키고 아껴 쓰는 방법을 연구하는 사람들이 있어요.",
    career: "수자원 연구원",
    live: "rainNow",
    sources: [
      { label: "한국과학기술정보 학술 발표 — 제주도 지하수 특성", url: "https://koreascience.kr/article/CFKO201732863556258.pdf" },
      { label: "제주연구원 제주지하수연구센터 — 지하수와 용천수의 순환", url: "https://koreascience.or.kr/article/JAKO202431157664913.page?lang=ko" },
    ],
  },
  {
    id: "oreum",
    no: 6,
    layer: "midland",
    lab: "earth",
    emoji: "🗻",
    title: "368개의 작은 화산, 오름",
    question: "한라산 둘레에 봉긋봉긋한 언덕은 무엇일까?",
    story: {
      k: "한라산 둘레에는 작은 동산이 아주 많아요. 옛날에 작은 화산이 터져서 생겼어요.",
      g12: "제주에는 ‘오름’이라는 작은 화산이 아주 많아요. 한라산 아기 화산 같아요.",
      g34: "오름은 큰 화산인 한라산 둘레에서 따로 터진 작은 화산이에요. 모양도 말굽 모양, 원뿔 모양 등 여러 가지예요.",
      g5: "오름은 기생화산이라고도 해요. 1997년 조사로 368개가 정리되었고, 대부분 한라산 둘레의 중산간에 모여 있어요.",
    },
    jejuFacts: ["1997년 제주도 오름 종합 조사에서 368곳이 정리되었어요(제주시 210곳, 서귀포시 158곳). 이후 조사에서 달라졌을 수 있어요."],
    activity: {
      title: "3D 제주에서 오름 그림자 찾기",
      minutes: 10,
      steps: ["홈의 3D 제주에서 ‘오름’ 시점을 눌러요.", "지금 해의 방향과 오름 그림자가 어느 쪽에 생기는지 봐요.", "해가 낮을수록 그림자가 길어지는지 예측해요."],
    },
    science: "기생화산(측화산)",
    future: "화산 지형 자료로 3D 지도를 만드는 사람을 공간정보 전문가라고 해요.",
    career: "공간정보 전문가",
    live: "oreumSun",
    related: [{ href: "/map", label: "🏝️ 3D 제주에서 오름 보기" }],
    sources: [
      { label: "공공데이터포털 — 제주특별자치도 제주오름 요약설명", url: "https://www.data.go.kr/data/15096996/fileData.do" },
      { label: "Wikipedia — Jeju oreum", url: "https://en.wikipedia.org/wiki/Jeju_oreum" },
    ],
  },
  {
    id: "gotjawal",
    no: 7,
    layer: "midland",
    lab: "bio",
    emoji: "🌿",
    title: "용암 위의 숲, 곶자왈",
    question: "돌투성이 땅에서 어떻게 숲이 자랄까?",
    story: {
      k: "제주에는 울퉁불퉁 돌 위에 나무가 자라는 신기한 숲이 있어요.",
      g12: "곶자왈은 용암이 깨진 돌 위에 생긴 숲이에요. 돌 틈에 뿌리를 내리고 나무가 자라요.",
      g34: "‘곶’은 숲, ‘자왈’은 돌덩이가 많은 곳이라는 제주말이에요. 돌 틈으로 물과 공기가 드나들어 독특한 숲이 생겨요.",
      g5: "곶자왈은 용암이 쪼개진 울퉁불퉁한 땅 위에 생긴 숲이에요. 돌 틈의 공기와 물 덕분에 다양한 식물이 함께 살아요.",
    },
    jejuFacts: ["곶자왈은 제주어로 ‘곶’(숲)과 ‘자왈’(자갈·바위 덩어리)이 합쳐진 말로, 화산암괴가 불규칙하게 널린 땅에 생긴 숲이에요."],
    activity: {
      title: "돌 틈 화분 관찰",
      minutes: 15,
      steps: ["작은 화분에 자갈을 깔고 그 틈에 씨앗(콩·새싹)을 심어요.", "흙 화분과 함께 며칠 동안 싹이 나는지 비교해요.", "뿌리가 어디로 뻗는지 그림으로 그려요."],
    },
    science: "생태계와 서식지",
    future: "숲의 다양한 생물을 조사하고 지키는 사람을 생태학자라고 해요.",
    career: "생태학자",
    live: "forestAir",
    sources: [{ label: "경향신문 — 곶자왈 (2015)", url: "https://www.khan.co.kr/article/201506182152475" }],
  },
  {
    id: "solar-island",
    no: 8,
    layer: "midland",
    lab: "energy",
    emoji: "☀️",
    title: "햇빛으로 전기를 만드는 섬",
    question: "전기가 너무 많아서 발전기를 멈추는 날도 있을까?",
    story: {
      k: "해님 빛을 받으면 전기를 만드는 판이 있어요. 제주 지붕과 들판에 많아요.",
      g12: "제주에는 햇빛과 바람으로 전기를 만드는 곳이 많아요. 깨끗한 전기예요.",
      g34: "햇빛이 많은 날은 태양광 전기가 많이 만들어져요. 그런데 쓰는 전기보다 많으면 저장하거나 보내기 어려워요.",
      g5: "만든 전기가 쓰는 전기보다 너무 많으면 전기가 흐르는 길(전력망)이 위험해질 수 있어요. 그래서 제주에서는 발전기를 잠시 멈추는 출력제한을 하기도 해요.",
    },
    jejuFacts: [
      "제주는 ‘카본프리 아일랜드 2030’ 계획으로 2030년까지 섬의 전력수요를 신재생에너지로 채우는 목표를 세웠어요.",
      "제주의 재생에너지 출력제한은 2015년 처음 3회 있었고, 2020년에는 풍력발전기에 77번 시행되었다고 산업통상자원부가 설명했어요.",
    ],
    activity: {
      title: "전기 저금통 놀이",
      minutes: 15,
      steps: ["컵 하나를 ‘전기를 쓰는 곳’, 물병을 ‘발전소’로 정해요.", "물을 너무 빨리 부으면 넘친다는 것을 보여 줘요.", "넘치지 않게 하려면? (그릇 더하기 = 저장, 천천히 붓기 = 출력제한)"],
    },
    science: "전력 수요와 공급의 균형",
    future: "남는 전기를 저장하거나 수소로 바꾸는 기술을 연구하는 사람들이 있어요.",
    career: "에너지 저장 연구원",
    live: "solarSky",
    sources: [
      { label: "OECD OPSI — Carbon Free Island Jeju by 2030", url: "https://oecd-opsi.org/innovations/carbon-free-island-jeju-by-2030/" },
      { label: "산업통상자원부 해명자료 — 제주 풍력 출력제어", url: "https://www.motir.go.kr/attach/down/095a2dda9c864e1d90d751f7668a1117/fb072365fa036fa050a27477e3da50ec" },
    ],
  },
  {
    id: "korean-fir",
    no: 9,
    layer: "hallasan",
    lab: "bio",
    emoji: "🌲",
    title: "한라산 꼭대기의 구상나무",
    question: "추운 산꼭대기에만 사는 나무가 있을까?",
    story: {
      k: "한라산 높은 곳에는 크리스마스 나무를 닮은 구상나무가 살아요.",
      g12: "구상나무는 세계에서 우리나라에만 사는 나무예요. 한라산 높은 곳에 많아요.",
      g34: "구상나무는 시원한 높은 산을 좋아해요. 그런데 날씨가 따뜻해지면서 말라 죽는 나무가 늘고 있어요.",
      g5: "구상나무는 우리나라에만 자라는 나무예요. 한라산 구상나무 숲은 20년 사이(1997~2016) 넓이가 약 3분의 1 줄었다는 조사가 있어요. 기후변화가 원인으로 꼽혀요.",
    },
    jejuFacts: [
      "구상나무는 세계에서 우리나라에만 자생하는 고유종으로, 한라산·지리산·덕유산의 높은 곳에서 자라요.",
      "국립산림과학원 등의 조사로 한라산 구상나무의 고사가 늘고, 제주 구상나무 숲 면적이 1997~2016년 사이 33.3% 줄었다는 보고가 있어요.",
    ],
    activity: {
      title: "높이와 온도 지도 그리기",
      minutes: 10,
      steps: ["오늘 제주시와 한라산 쪽 기온을 적어요.", "높이가 높은 곳일수록 시원한 이유를 이야기해요.", "날씨가 따뜻해지면 구상나무는 어디로 가야 할지 생각해요."],
    },
    science: "고산 식물과 기후변화",
    future: "사라질 위기의 나무 씨앗을 모아 지키는 식물 연구원이 있어요.",
    career: "산림 연구원",
    live: "hallasanCold",
    sources: [
      { label: "한라산 영실 장기생태연구 — 구상나무 숲 식생 변화", url: "https://koreascience.or.kr/article/JAKO201810237887531.page?lang=ko" },
      { label: "경향신문 — 구상나무 (2021-10-24)", url: "https://www.khan.co.kr/article/202110240949001" },
    ],
  },
  {
    id: "canopus",
    no: 10,
    layer: "sky",
    lab: "space",
    emoji: "⭐",
    title: "제주에서만 보이는 별, 노인성",
    question: "서울에서는 안 보이는데 제주에서는 보이는 별이 있을까?",
    story: {
      k: "아주 남쪽 바다 위에 반짝이는 별이 있어요. 제주에서 볼 수 있는 특별한 별이에요.",
      g12: "노인성은 남쪽 하늘 아주 낮은 곳에 뜨는 밝은 별이에요. 우리나라에서는 제주처럼 남쪽에서 볼 수 있어요.",
      g34: "노인성(카노푸스)은 시리우스 다음으로 밝게 보이는 별이에요. 남쪽으로 갈수록 더 높이 떠서 제주에서는 남쪽 수평선 바로 위에 보여요.",
      g5: "제주(북위 약 33.5도)에서 노인성은 남쪽 하늘 약 3.5도까지 떠요. 서울에서는 지평선 아래라 볼 수 없어요. 내가 있는 위도에 따라 보이는 별이 달라져요.",
    },
    jejuFacts: [
      "한국천문연구원 설명에 따르면 노인성은 제주에서 남중고도 약 +3.5도로 남쪽 바다가 트인 곳에서 볼 가능성이 있고, 서울에서는 지평선 아래예요. 추분부터 춘분 무렵까지 정남쪽에서 보여요.",
      "옛날부터 노인성을 보면 오래 산다는 믿음이 있어 ‘장수의 별’로 불렸어요.",
    ],
    activity: {
      title: "위도와 별 높이 실험",
      minutes: 10,
      steps: ["공(지구)에 서울과 제주 자리를 표시해요.", "멀리 남쪽에 손전등(별)을 두고 두 자리에서 보이는지 비교해요.", "남쪽으로 갈수록 남쪽 별이 더 높이 보이는 이유를 말해요."],
    },
    science: "위도와 별의 고도",
    future: "별빛을 모아 우주를 연구하는 천문학자가 있어요.",
    career: "천문학자",
    live: "southStar",
    sources: [
      { label: "한국천문연구원 천문우주지식정보 — 노인성 FAQ", url: "https://astro.kasi.re.kr/community/post/faq/55809" },
      { label: "세계일보 — 노인성, 겨울 서귀포 밤하늘 (2023-02-13)", url: "https://www.segye.com/newsView/20230213518295" },
    ],
  },
  {
    id: "iss-over-jeju",
    no: 11,
    layer: "space",
    lab: "space",
    emoji: "🛰️",
    title: "제주 하늘을 지나는 우주 집",
    question: "사람이 사는 우주 집이 제주 위로도 지나갈까?",
    story: {
      k: "하늘 높이 사람이 사는 우주 집이 있어요. 가끔 제주 하늘 위를 슝 지나가요.",
      g12: "우주 집(국제우주정거장)은 지구를 빙글빙글 돌아요. 저녁에 밝은 별처럼 지나가는 걸 볼 수 있어요.",
      g34: "우주 집은 약 400km 높이에서 약 1시간 30분마다 지구를 한 바퀴 돌아요. 해가 진 뒤 햇빛을 받으면 맨눈으로 보여요.",
      g5: "우주 집이 보이려면 우리 쪽 하늘은 어둡고, 우주 집에는 햇빛이 닿아야 해요. 그래서 해 진 뒤나 해 뜨기 전에 잘 보여요.",
    },
    jejuFacts: ["우주 집이 지나가는 시각은 궤도 자료로 미리 계산할 수 있어요. 이 앱의 ‘우주 집 잡기’가 제주시 하늘 기준으로 계산해요."],
    activity: {
      title: "오늘 밤 우주 집 관측 약속",
      minutes: 5,
      steps: ["‘우주 집 잡기’에서 다음에 보이는 시각과 방향을 적어요.", "집에서 가족과 그 방향 하늘을 봐요(어른과 함께).", "깜빡이지 않고 움직이는 밝은 점을 찾았는지 다음 날 이야기해요."],
    },
    science: "인공위성과 궤도",
    future: "우주에서 지구를 관측하는 위성을 운영하는 사람들이 있어요.",
    career: "위성 운영 엔지니어",
    live: "issNow",
    related: [{ href: "/play/iss", label: "🛰️ 우주 집 잡기" }],
    sources: [{ label: "NASA — Spot the Station FAQ", url: "https://www.nasa.gov/general/spot-the-station-frequently-asked-questions/" }],
  },
  {
    id: "small-satellite",
    no: 12,
    layer: "space",
    lab: "space",
    emoji: "📡",
    title: "제주에서 만드는 작은 위성",
    question: "제주에서 우주로 가는 위성을 만들 수 있을까?",
    story: {
      k: "우주에서 지구 사진을 찍는 작은 위성이 있어요. 제주에서도 위성을 만들어요.",
      g12: "작은 위성은 우주에서 구름과 바다, 땅의 사진을 찍어서 보내 줘요.",
      g34: "위성 사진으로 구름의 움직임, 바다 온도, 숲의 변화를 알 수 있어요. 제주는 작은 위성 산업을 키우고 있어요.",
      g5: "작은 위성 여러 대가 함께 돌면 같은 곳을 더 자주 찍을 수 있어요. 제주는 정부가 정한 3대 성장엔진에 ‘소형위성시스템’을 넣었어요.",
    },
    jejuFacts: [
      "정부의 ‘5극3특’ 전략에서 제주 3대 성장엔진으로 재생에너지 융복합시스템 · 소형위성시스템 · 청정바이오 웰니스가 확정되었다고 보도되었어요.",
      "언론 보도에 따르면 한화시스템 제주우주센터가 2025년 12월 서귀포에 준공되었어요.",
    ],
    activity: {
      title: "위성 사진 탐정",
      minutes: 10,
      steps: ["오늘 하늘 상태(맑음·구름많음·흐림)를 확인해요.", "위성에서 제주를 내려다보면 어떻게 보일지 그림으로 그려요.", "구름이 많으면 위성이 땅을 잘 못 찍는 이유를 이야기해요."],
    },
    science: "원격 탐사",
    future: "위성 사진을 분석해 날씨와 농사를 돕는 사람을 위성 데이터 분석가라고 해요.",
    career: "위성 데이터 분석가",
    live: "solarSky",
    sources: [
      { label: "한라일보 — 제주 3대 성장엔진", url: "http://www.ihalla.com/article.php?aid=1787728732789735073" },
      { label: "경향신문 — 한화시스템 제주우주센터 준공 (2025-12-02)", url: "https://www.khan.co.kr/article/202512022136005" },
    ],
  },
];
