// 오늘의 탐구 한 판(/try): 지금 제주 데이터로 "예측 → 관찰 → 놀람 → 이름 붙이기" 문제를 만듭니다.
// 순수 함수라 화면 없이 테스트합니다. 값이 없는 문제는 만들지 않습니다(지어내지 않음).
import type { JejuNow } from "@/lib/now";

export type QuestId = "cold" | "windmill" | "tide" | "iss";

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
  const { coast, hallasan, sea, space } = data.layers;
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
  return out;
}

/** 한 판에 낼 문제: 있는 것 중 앞에서부터 최대 n개. */
export function pickRound(quests: Quest[], n = 3): Quest[] {
  return quests.slice(0, n);
}

/** 맞힌 수에 따른 마무리 한 줄. 틀려도 칭찬해요(예측은 맞히는 게 아니라 생각해 보는 것). */
export function finishLine(right: number, total: number): string {
  if (total === 0) return "오늘은 데이터를 받지 못했어요. 선생님께 물어보자!";
  if (right === total) return "모두 맞혔어요! 데이터 탐정이에요.";
  if (right === 0) return "예측이 빗나가서 더 많이 배웠어요!";
  return `${total}개 중 ${right}개 맞혔어요. 빗나간 것도 새로 알게 됐어요!`;
}
