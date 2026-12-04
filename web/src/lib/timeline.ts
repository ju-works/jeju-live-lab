// 3D 제주 "시간 이동"과 "데이터 겹". 순수 함수라 화면 없이 테스트합니다.
// 원칙: 그 시각의 자료가 있을 때만 움직입니다. 해·달 자리는 계산(언제나 가능), 물 높이는 조위 예측표,
// 바람·구름은 기상청 초단기예보(앞으로 약 6시간)에서만 꺼냅니다. 자료가 없는 시각은 "없음"으로 두고 지어내지 않습니다.
import type { JejuNow } from "@/lib/now";

export type LayerId = "base" | "wind" | "temp" | "seatemp" | "energy" | "water";
export const LAYERS: { id: LayerId; label: string; emoji: string; hint: string }[] = [
  { id: "base", label: "기본", emoji: "🏝️", hint: "풍차·바다·구름·해와 달이 지금 데이터로 움직여요." },
  { id: "wind", label: "바람", emoji: "🌬️", hint: "화살표가 바람이 불어 가는 쪽으로 흘러요. 길고 빠를수록 센 바람이에요." },
  { id: "temp", label: "높이별 기온", emoji: "🌡️", hint: "제주시와 한라산 두 곳의 기온을 높이에 따라 이어서 칠한 어림이에요. 땅을 누르면 그곳 값을 보여 줘요." },
  { id: "seatemp", label: "바다 수온", emoji: "🌊", hint: "북쪽(제주·성산포)과 남쪽(서귀포·모슬포) 바다의 지금 수온이에요. 파랄수록 차갑고, 주황일수록 따뜻해요." },
  { id: "energy", label: "에너지", emoji: "⚡", hint: "풍력 발전 시설 자리(대략)와 지금 바람 · 해 높이로 본 풍차 · 태양광 이야기예요. 풍차는 지금 바람만큼 돌아요." },
  { id: "water", label: "물", emoji: "💧", hint: "한라산에 내린 비가 땅속으로 스며들어 바닷가에서 용천수로 솟는 길이에요(물길은 그림으로 나타낸 어림). 물방울 수는 지금 한라산 비로 정해요." },
];

export type Source = "now" | "forecast" | "predicted" | "none";

export type SceneState = {
  at: Date; // 장면의 시각(해·달 계산용)
  wind: number | null;
  wind_dir: number | null;
  wind_src: Source;
  sky_code: number | null;
  sky_src: Source;
  tide_cm: number | null;
  tide_src: Source;
};

const HOUR = 60 * 60 * 1000;

/** 한국 시각 글자 "2026-12-01 10:00" 또는 ISO → Date. */
export function parseKst(text: string): Date | null {
  if (text.includes("T")) {
    const d = new Date(text);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const m = text.match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
  if (!m) return null;
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] - 9, +m[5]));
}

/** Date → 한국 시각 "HH:MM". */
export function kstHHMM(at: Date): string {
  const k = new Date(at.getTime() + 9 * HOUR);
  return `${String(k.getUTCHours()).padStart(2, "0")}:${String(k.getUTCMinutes()).padStart(2, "0")}`;
}

/** 데이터가 모인 날(한국 날짜) 0시. 시간 이동 막대는 이날 0시~24시입니다. */
export function dayStart(data: JejuNow): Date {
  const base = parseKst(data.updated_at) ?? new Date();
  const k = new Date(base.getTime() + 9 * HOUR);
  return new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate(), -9, 0));
}

/** 조위 예측표에서 그 시각 값을 앞뒤 두 점으로 이어 읽습니다. 표 밖이면 null. */
export function tideAt(series: { at: string; tide_cm: number | null }[], at: Date): number | null {
  const pts = series
    .map((p) => ({ t: parseKst(p.at)?.getTime() ?? NaN, v: p.tide_cm }))
    .filter((p): p is { t: number; v: number } => !Number.isNaN(p.t) && p.v != null)
    .sort((a, b) => a.t - b.t);
  const t = at.getTime();
  for (let i = 0; i < pts.length - 1; i++) {
    if (t >= pts[i].t && t <= pts[i + 1].t) {
      const k = (t - pts[i].t) / (pts[i + 1].t - pts[i].t || 1);
      return pts[i].v + (pts[i + 1].v - pts[i].v) * k;
    }
  }
  return pts.length && t === pts[pts.length - 1].t ? pts[pts.length - 1].v : null;
}

/**
 * 초단기예보 한 칸 찾기. sky_next 는 지금 시각부터 1시간씩 이어지고 "HH:MM" 만 적혀 있어서,
 * 데이터가 모인 시각의 정시부터 차례로 날짜를 붙여 맞춥니다.
 */
export function forecastAt(data: JejuNow, at: Date) {
  const list = data.layers.coast?.sky_next ?? [];
  const base = parseKst(data.updated_at);
  if (!list.length || !base) return null;
  const first = new Date(Math.floor(base.getTime() / HOUR) * HOUR);
  // 첫 칸의 시각이 정시와 다르면(예보가 늦게 시작) 그 칸 시각으로 맞춥니다.
  const firstHour = Number(list[0].time.slice(0, 2));
  const shift = ((firstHour - Number(kstHHMM(first).slice(0, 2)) + 24) % 24) * HOUR;
  const i = Math.floor((at.getTime() - first.getTime() - shift) / HOUR);
  return i >= 0 && i < list.length ? list[i] : null;
}

/** 지금(at 없음) 또는 고른 시각의 장면 상태. */
export function sceneStateAt(data: JejuNow | null, at: Date | null): SceneState {
  const coast = data?.layers.coast ?? null;
  const sea = data?.layers.sea ?? null;
  if (!at || !data) {
    return {
      at: new Date(),
      wind: coast?.wind ?? null,
      wind_dir: coast?.wind_dir ?? null,
      wind_src: coast?.wind != null ? "now" : "none",
      sky_code: coast?.sky_code ?? null,
      sky_src: coast?.sky_code != null ? "now" : "none",
      tide_cm: sea?.tide_cm ?? null,
      tide_src: sea?.tide_cm != null ? "now" : "none",
    };
  }
  const f = forecastAt(data, at);
  const tide = tideAt(sea?.tide_predicted ?? [], at);
  return {
    at,
    wind: f?.wind ?? null,
    wind_dir: f?.wind_dir ?? null,
    wind_src: f?.wind != null ? "forecast" : "none",
    sky_code: f?.sky_code ?? null,
    sky_src: f ? "forecast" : "none",
    tide_cm: tide,
    tide_src: tide != null ? "predicted" : "none",
  };
}

export function sourceLabel(src: Source): string {
  return { now: "관측", forecast: "기상청 예보", predicted: "조위 예측표", none: "이 시각 자료 없음" }[src];
}

// ── 높이별 기온 겹 ─────────────────────────────────────

/** 제주시 관측 칸의 대략 높이(m). 기상청 5km 칸 값이라 정확한 지점 높이가 아니어서 어림으로 씁니다. */
export const COAST_HEIGHT_M = 20;

/**
 * 높이(m) → 어림 기온. 제주시(낮은 곳)와 한라산(높은 곳) 두 관측을 높이에 따라 곧게 잇습니다.
 * 두 값 밖(바다 · 정상보다 높은 곳)은 가까운 끝 값을 씁니다. 하나라도 없으면 null(칠하지 않음).
 */
export function tempAtHeight(meters: number, coastTemp: number | null, hallasan: { temp: number | null; height_m: number } | null): number | null {
  if (coastTemp == null || hallasan?.temp == null) return null;
  const k = Math.min(1, Math.max(0, (meters - COAST_HEIGHT_M) / (hallasan.height_m - COAST_HEIGHT_M)));
  return coastTemp + (hallasan.temp - coastTemp) * k;
}

/** 기온 → 색(sRGB 0~1). 영하는 파랑, 10℃ 언저리는 초록빛, 25℃ 이상은 주황. */
export function tempColor(t: number): [number, number, number] {
  const stops: [number, [number, number, number]][] = [
    [-10, [0.18, 0.27, 0.77]],
    [0, [0.55, 0.75, 0.95]],
    [10, [0.55, 0.8, 0.55]],
    [18, [0.98, 0.85, 0.4]],
    [28, [0.85, 0.32, 0.05]],
  ];
  if (t <= stops[0][0]) return stops[0][1];
  for (let i = 0; i < stops.length - 1; i++) {
    const [t0, c0] = stops[i];
    const [t1, c1] = stops[i + 1];
    if (t <= t1) {
      const k = (t - t0) / (t1 - t0);
      return [c0[0] + (c1[0] - c0[0]) * k, c0[1] + (c1[1] - c0[1]) * k, c0[2] + (c1[2] - c0[2]) * k];
    }
  }
  return stops[stops.length - 1][1];
}

/** 바람 화살표가 1초에 가는 거리(모델 단위)와 방향. 풍향은 "불어오는 쪽"이라 반대로 갑니다. */
export function windArrow(windDir: number | null, wind: number | null): { x: number; z: number; speed: number; angle: number } | null {
  if (windDir == null || wind == null) return null;
  const toward = ((windDir + 180) % 360) * (Math.PI / 180);
  const speed = 0.05 + Math.min(wind, 20) * 0.04;
  return { x: Math.sin(toward), z: -Math.cos(toward), speed, angle: toward };
}
