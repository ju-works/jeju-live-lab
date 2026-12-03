// 오늘의 탐구 한 판(/try): 지금 제주 데이터로 "예측 → 관찰 → 놀람 → 이름 붙이기" 문제를 만듭니다.
// 순수 함수라 화면 없이 테스트합니다. 값이 없는 문제는 만들지 않습니다(지어내지 않음).
import { daylightHours } from "@/lib/missions";
import type { JejuNow } from "@/lib/now";

export type QuestId = "cold" | "windmill" | "tide" | "iss" | "solar" | "daylight" | "moon" | "issSpeed" | "seaWarm" | "hallaWind";
export type Topic = Quest["topic"];
export const TOPICS: { topic: Topic; color: string; card: string; hint: string }[] = [
  { topic: "에너지", color: "var(--color-energy)", card: "/cards/lab-energy.svg", hint: "바람 · 햇빛" },
  { topic: "우주", color: "var(--color-space)", card: "/cards/lab-space.svg", hint: "우주 집 · 달" },
  { topic: "바다", color: "var(--color-sea)", card: "/jeju/haenyeo-tide.svg", hint: "밀물 · 바닷물" },
  { topic: "한라산", color: "var(--color-land)", card: "/jeju/oreum.svg", hint: "추위 · 바람" },
];

export type Quest = {
  id: QuestId;
  topic: "에너지" | "우주" | "바다" | "한라산";
  color: string; // 주제 색(css 변수)
  card: string; // 그림 카드 경로
  ask: string; // 예측 질문(2줄 이내)
  choices: { key: string; label: string }[];
  answer: string; // 맞는 choices.key
  reveal: string; // 관찰: 실제 값 한 줄
  wow: string; // 놀람: 숫자로 느끼는 한 줄
  name: string; // 이름 붙이기: 오늘 배운 말
  future: string; // 미래 연결 한 줄
  source: string; // 출처 · 관측 시각
};

const r1 = (n: number) => Math.round(n * 10) / 10;

export function buildQuests(data: JejuNow | null): Quest[] {
  if (!data) return [];
  const { coast, hallasan, sea, sky, space } = data.layers;
  const out: Quest[] = [];

  if (coast?.temp != null && hallasan?.temp != null) {
    const diff = r1(coast.temp - hallasan.temp);
    out.push({
      id: "cold",
      topic: "한라산",
      color: "var(--color-land)",
      card: "/missions/l01-hallasan-colder.svg",
      ask: `한라산 꼭대기와 제주시 바닷가,\n지금 어디가 더 추울까?`,
      choices: [
        { key: "halla", label: "한라산 꼭대기" },
        { key: "coast", label: "제주시 바닷가" },
        { key: "same", label: "똑같아" },
      ],
      answer: Math.abs(diff) < 0.5 ? "same" : diff > 0 ? "halla" : "coast",
      reveal: `제주시 ${coast.temp}℃ · 한라산(${hallasan.height_m.toLocaleString("ko-KR")}m) ${hallasan.temp}℃`,
      wow: Math.abs(diff) < 0.5 ? "오늘은 두 곳 기온이 거의 같아요!" : `두 곳이 ${Math.abs(diff)}℃나 달라요!`,
      name: "높이 올라갈수록 공기가 차가워져요",
      future: "그래서 높은 하늘을 나는 비행기와 우주선은 추위를 견디게 만들어요.",
      source: `기상청 · ${coast.observed_at}`,
    });
  }

  if (coast?.wind != null) {
    const spins = coast.wind >= 3;
    out.push({
      id: "windmill",
      topic: "에너지",
      color: "var(--color-energy)",
      card: "/missions/e03-turbine-spinning.svg",
      ask: `지금 제주 바람으로\n풍차가 빙글빙글 돌 수 있을까?`,
      choices: [
        { key: "yes", label: "돌아요" },
        { key: "no", label: "거의 안 돌아요" },
      ],
      answer: spins ? "yes" : "no",
      reveal: `제주시 바람 초속 ${coast.wind}m (풍차는 초속 3m쯤부터 돌아요)`,
      wow: spins ? `1초에 ${coast.wind}m씩 바람이 달려와 날개를 밀어요!` : "바람이 약하면 커다란 풍차도 쉬어요.",
      name: "바람의 힘으로 전기를 만들어요 — 풍력 발전",
      future: "제주 바다 위에도 바람으로 전기를 만드는 커다란 풍차가 서 있어요.",
      source: `기상청 · ${coast.observed_at}`,
    });
  }

  if (sea?.tide_trend === "rising" || sea?.tide_trend === "falling") {
    out.push({
      id: "tide",
      topic: "바다",
      color: "var(--color-sea)",
      card: "/missions/l02-tide-in-out.svg",
      ask: `바닷물이 지금 바닷가로\n들어오고 있을까, 나가고 있을까?`,
      choices: [
        { key: "rising", label: "들어와요" },
        { key: "falling", label: "나가요" },
      ],
      answer: sea.tide_trend,
      reveal: `${sea.station} 바닷물 높이 ${sea.tide_cm ?? "—"}cm · ${sea.tide_trend === "rising" ? "밀물(들어오는 중)" : "썰물(나가는 중)"}`,
      wow: "바닷물은 하루에 두 번쯤 들어왔다 나가요!",
      name: "달이 바닷물을 끌어당겨요 — 밀물과 썰물",
      future: "바닷물이 오르내리는 힘으로도 전기를 만들 수 있어요.",
      source: `국립해양조사원 · ${sea.tide_observed_at ?? "—"}`,
    });
  }

  const iss = space?.iss;
  if (iss && hallasan?.height_m) {
    const times = (iss.altitude_km * 1000) / hallasan.height_m;
    const options = [10, 50, 200];
    const near = options.reduce((a, b) => (Math.abs(b - times) < Math.abs(a - times) ? b : a));
    out.push({
      id: "iss",
      topic: "우주",
      color: "var(--color-space)",
      card: "/missions/s08-hallasan-vs-space.svg",
      ask: `사람이 사는 우주 집은\n한라산보다 몇 배 높이 떠 있을까?`,
      choices: options.map((n) => ({ key: String(n), label: `${n}배쯤` })),
      answer: String(near),
      reveal: `우주 집 높이 약 ${Math.round(iss.altitude_km)}km · 한라산 ${hallasan.height_m.toLocaleString("ko-KR")}m`,
      wow: `한라산을 ${Math.round(times)}개 쌓아야 닿아요!`,
      name: "우주 집(국제우주정거장)은 약 400km 위를 돌아요",
      future: "우주에서 찍은 구름 사진으로 내일 날씨를 미리 알 수 있어요.",
      source: `Where the ISS at · ${iss.observed_at}`,
    });
  }

  if (coast?.sky_code != null) {
    const sunny = coast.sky_code === 1;
    out.push({
      id: "solar",
      topic: "에너지",
      color: "var(--color-energy)",
      card: "/missions/e08-cloud-solar.svg",
      ask: `지금 제주 하늘이면\n햇빛 전기를 많이 만들 수 있을까?`,
      choices: [
        { key: "many", label: "많이 만들어요" },
        { key: "less", label: "조금 덜 만들어요" },
      ],
      answer: sunny ? "many" : "less",
      reveal: `제주시 하늘: ${coast.sky_code === 1 ? "맑음" : coast.sky_code === 3 ? "구름 많음" : "흐림"}`,
      wow: sunny ? "구름이 없으면 햇빛이 판에 곧장 닿아요!" : "구름이 햇빛을 가리면 전기가 줄어요.",
      name: "햇빛으로 전기를 만들어요 — 태양광 발전",
      future: "제주 지붕과 들판 곳곳에서 햇빛 판이 전기를 만들고 있어요.",
      source: `기상청 · ${coast.observed_at}`,
    });
  }

  if (sky?.sunrise && sky?.sunset) {
    const h = daylightHours(sky.sunrise, sky.sunset);
    out.push({
      id: "daylight",
      topic: "에너지",
      color: "var(--color-energy)",
      card: "/missions/e07-daylight-hours.svg",
      ask: `오늘 해가 떠 있는 시간은\n12시간보다 길까, 짧을까?`,
      choices: [
        { key: "long", label: "12시간보다 길어요" },
        { key: "short", label: "12시간보다 짧아요" },
      ],
      answer: h >= 12 ? "long" : "short",
      reveal: `해 뜸 ${sky.sunrise} · 해 짐 ${sky.sunset}`,
      wow: `오늘 낮은 약 ${h}시간이에요!`,
      name: "계절마다 낮 길이가 달라져요",
      future: "낮이 긴 여름에는 햇빛 전기도 더 오래 만들 수 있어요.",
      source: sky.source,
    });
  }

  if (sky?.moon_age != null && sky.moon_age >= 1.5 && sky.moon_age <= 28) {
    const a = sky.moon_age;
    const key = a < 5 || a > 24.5 ? "thin" : a < 10 || a > 19.5 ? "half" : "full";
    out.push({
      id: "moon",
      topic: "우주",
      color: "var(--color-space)",
      card: "/missions/s04-moon-shape.svg",
      ask: `오늘 달은\n어떤 모양일까?`,
      choices: [
        { key: "thin", label: "가느다란 달" },
        { key: "half", label: "반달쯤" },
        { key: "full", label: "둥근 달" },
      ],
      answer: key,
      reveal: `달 나이 ${Math.round(a * 10) / 10}일 (약 29.5일마다 한 바퀴)`,
      wow: "달은 스스로 빛나지 않고 햇빛을 받은 쪽만 보여요!",
      name: "달 모양은 날마다 조금씩 바뀌어요",
      future: "달의 끌어당기는 힘이 바닷물을 움직여요.",
      source: sky.source,
    });
  }

  if (space?.iss) {
    const kms = space.iss.velocity_kmh / 3600;
    out.push({
      id: "issSpeed",
      topic: "우주",
      color: "var(--color-space)",
      card: "/missions/s01-find-iss.svg",
      ask: `우주 집은 얼마나 빠를까?\n하나를 골라 봐요!`,
      choices: [
        { key: "car", label: "자동차만큼" },
        { key: "plane", label: "비행기만큼" },
        { key: "bullet", label: "총알보다 훨씬 빨리" },
      ],
      answer: "bullet",
      reveal: `1초에 약 ${kms.toFixed(1)}km를 날아요`,
      wow: `제주 한 바퀴(약 180km)를 약 ${Math.round(180 / kms)}초에 돌 수 있어요!`,
      name: "우주 집은 빠르게 돌아서 떨어지지 않아요",
      future: "우주에서 지구를 도는 위성들도 이렇게 빠르게 날아요.",
      source: `Where the ISS at · ${space.iss.observed_at}`,
    });
  }

  if (sea?.water_temp != null && coast?.temp != null && Math.abs(sea.water_temp - coast.temp) >= 0.5) {
    out.push({
      id: "seaWarm",
      topic: "바다",
      color: "var(--color-sea)",
      card: "/jeju/haenyeo-tide.svg",
      ask: `지금 바닷물과 바닷가 공기,\n어느 쪽이 더 따뜻할까?`,
      choices: [
        { key: "sea", label: "바닷물" },
        { key: "air", label: "공기" },
      ],
      answer: sea.water_temp > coast.temp ? "sea" : "air",
      reveal: `바닷물 ${sea.water_temp}℃ · 공기 ${coast.temp}℃`,
      wow: `${r1(Math.abs(sea.water_temp - coast.temp))}℃ 차이가 나요!`,
      name: "바닷물은 천천히 데워지고 천천히 식어요",
      future: "바닷물의 따뜻함으로 건물을 데우는 기술도 있어요.",
      source: `국립해양조사원 · ${sea.water_temp_observed_at ?? "—"}`,
    });
  }

  if (coast?.wind != null && hallasan?.wind != null && Math.abs(coast.wind - hallasan.wind) >= 0.5) {
    out.push({
      id: "hallaWind",
      topic: "한라산",
      color: "var(--color-land)",
      card: "/jeju/korean-fir.svg",
      ask: `한라산 꼭대기와 바닷가,\n지금 바람은 어디가 더 셀까?`,
      choices: [
        { key: "halla", label: "한라산 꼭대기" },
        { key: "coast", label: "바닷가" },
      ],
      answer: hallasan.wind > coast.wind ? "halla" : "coast",
      reveal: `한라산 초속 ${hallasan.wind}m · 제주시 초속 ${coast.wind}m`,
      wow: hallasan.wind > coast.wind ? "높은 곳은 막는 것이 없어 바람이 세요!" : "오늘은 바닷가 바람이 더 세요!",
      name: "높은 곳은 바람을 막는 것이 적어요",
      future: "그래서 바람 전기를 만드는 풍차는 바람이 잘 부는 곳에 세워요.",
      source: `기상청 · ${coast.observed_at}`,
    });
  }
  return out;
}

/** 한 판에 낼 문제: 주제를 고르면 그 주제만, 아니면 주제가 골고루 섞이게 최대 n개. */
export function pickRound(quests: Quest[], n = 3, topic?: Topic | null): Quest[] {
  if (topic) return quests.filter((q) => q.topic === topic).slice(0, n);
  const out: Quest[] = [];
  const seen = new Set<string>();
  for (const q of quests) {
    if (seen.has(q.topic)) continue;
    seen.add(q.topic);
    out.push(q);
  }
  for (const q of quests) if (!out.includes(q)) out.push(q);
  return out.slice(0, n);
}

/** 맞힌 수에 따른 마무리 한 줄. 틀려도 칭찬해요(예측은 맞히는 게 아니라 생각해 보는 것). */
export function finishLine(right: number, total: number): string {
  if (total === 0) return "오늘은 데이터를 받지 못했어요. 선생님께 물어보자!";
  if (right === total) return "모두 맞혔어요! 데이터 탐정이에요.";
  if (right === 0) return "예측이 빗나가서 더 많이 배웠어요!";
  return `${total}개 중 ${right}개 맞혔어요. 빗나간 것도 새로 알게 됐어요!`;
}
