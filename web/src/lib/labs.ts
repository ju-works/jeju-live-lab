// 연구소 4곳의 소개와 "지금 값" 계기판. 값은 서버 /now 의 실제 값만 쓰고, 없으면 "—" 로 둡니다.
import type { Lab } from "@/data/missions";
import { MISSIONS } from "@/data/missions";
import { kmLabel, num, tideTrendLabel } from "@/lib/format";
import { daylightHours, moonShapeName, windFriend } from "@/lib/missions";
import type { JejuNow } from "@/lib/now";
import { distanceKm, issAboveJeju, JEJU } from "@/lib/scene";

export type Gauge = { label: string; value: string; hint?: string };

export type LabInfo = {
  id: Lab;
  emoji: string;
  title: string;
  /** 정부가 정한 제주 3대 성장엔진 이름(바다·한라산은 성장엔진이 아니라 바탕 과학). */
  engine: string;
  color: string;
  tagline: string;
  /** 이 연구소에서 오늘 던지는 큰 질문. */
  bigQuestion: string;
  gauges: (data: JejuNow | null, sunAltitude: number | null) => Gauge[];
};

export const LAB_ORDER: Lab[] = ["energy", "space", "earth", "bio"];

export const LABS: Record<Lab, LabInfo> = {
  energy: {
    id: "energy",
    emoji: "⚡",
    title: "에너지 연구소",
    engine: "제주 성장엔진 · 재생에너지 융복합시스템",
    color: "var(--color-energy)",
    tagline: "오늘 제주의 바람과 햇빛은 전기를 얼마나 만들 수 있을까?",
    bigQuestion: "지금 바람이면 풍력발전기가 돌고 있을까?",
    gauges: (d) => {
      const c = d?.layers.coast;
      const s = d?.layers.sky;
      const solar = d?.observations?.jeju_solar;
      return [
        { label: "제주시 바람", value: num(c?.wind, " m/s"), hint: c?.wind != null ? `${windFriend(c.wind)} (보통 4 m/s 이상부터 풍력발전기가 활발히 돌아요)` : "공기가 움직이는 빠르기(m/s = 1초에 가는 미터)" },
        { label: "하늘", value: c?.sky_label ?? "—", hint: "구름이 적을수록 햇빛이 태양광 패널에 많이 닿아요" },
        { label: "낮 길이", value: s?.sunrise && s?.sunset ? `약 ${daylightHours(s.sunrise, s.sunset)}시간` : "—", hint: s?.sunrise && s?.sunset ? `${s.sunrise} ~ ${s.sunset} · 낮이 길수록 햇빛을 오래 모아요` : undefined },
        { label: "제주 일사량", value: num(solar?.mj_m2, " MJ/㎡", 2), hint: solar?.observed_at ? `1㎡ 땅에 1시간 동안 닿은 햇빛 에너지 (${solar.observed_at} · 기상청 API허브)` : "1㎡ 땅에 1시간 동안 닿은 햇빛 에너지 양" },
      ];
    },
  },
  space: {
    id: "space",
    emoji: "🛰️",
    title: "우주 연구소",
    engine: "제주 성장엔진 · 소형위성시스템",
    color: "var(--color-space)",
    tagline: "제주 하늘 위 400km, 사람이 사는 우주 집은 지금 어디에?",
    bigQuestion: "우주 집은 지금 제주에서 얼마나 멀리 있을까?",
    gauges: (d) => {
      const iss = d?.layers.space?.iss;
      const s = d?.layers.sky;
      return [
        {
          label: "우주 집(ISS)",
          value: iss ? (issAboveJeju(iss) ? "제주 하늘 위!" : kmLabel(distanceKm(JEJU, { lat: iss.lat, lng: iss.lon }))) : "—",
          hint: iss ? `높이 약 ${Math.round(iss.altitude_km)}km · 1시간에 약 27,600km를 날아요` : "고도 약 400km를 도는 국제우주정거장",
        },
        { label: "달 모양", value: s?.moon_age != null ? moonShapeName(s.moon_age) : "—", hint: s?.moon_age != null ? `달 나이 ${s.moon_age}일 (약 29.5일 주기로 차고 기울어요)` : undefined },
        { label: "해 지는 시각", value: s?.sunset ?? "—", hint: "해가 지고 하늘이 어두워지면 별과 우주 집을 찾기 쉬워요" },
      ];
    },
  },
  earth: {
    id: "earth",
    emoji: "🌊",
    title: "바다·한라산 연구소",
    engine: "바탕 과학 · 바다에서 한라산까지",
    color: "var(--color-sea)",
    tagline: "바다(0m)에서 한라산(1,947m)까지, 높이가 바뀌면 무엇이 바뀔까?",
    bigQuestion: "한라산은 제주시보다 몇 ℃ 더 추울까?",
    gauges: (d) => {
      const sea = d?.layers.sea;
      const c = d?.layers.coast;
      const h = d?.layers.hallasan;
      const aws = d?.observations?.mountain_aws;
      return [
        { label: "제주항 물 높이", value: num(sea?.tide_cm, " cm", 0), hint: sea?.tide_trend ? `${tideTrendLabel(sea.tide_trend)} · 달과 해의 당기는 힘으로 하루 두 번 오르내려요` : undefined },
        { label: "바닷물 온도", value: num(sea?.water_temp, "℃"), hint: "물은 땅보다 천천히 데워지고 천천히 식어요" },
        { label: "윗세오름 실측 기온", value: num(aws?.temp, "℃"), hint: aws?.observed_at ? `높이 약 1,700m 실제 온도 (${aws.observed_at} · 기상청 AWS)` : "윗세오름 관측값을 받지 못했어요" },
        {
          label: "한라산 쪽 기온",
          value: num(h?.temp, "℃"),
          hint: c?.temp != null && h?.temp != null ? `제주시보다 ${(c.temp - h.temp).toFixed(1)}℃ 낮아요 (보통 100m 오를 때마다 약 0.6℃ 내려가요)` : undefined,
        },
      ];
    },
  },
  bio: {
    id: "bio",
    emoji: "🌱",
    title: "바이오 연구소",
    engine: "제주 성장엔진 · 청정바이오 웰니스",
    color: "var(--color-land)",
    tagline: "햇빛이 센 날, 식물과 우리 몸은 어떻게 자기를 지킬까?",
    bigQuestion: "지금 해는 얼마나 높이 떠 있을까?",
    gauges: (d, sunAltitude) => {
      const c = d?.layers.coast;
      const uv = d?.observations?.gosan_uv;
      return [
        { label: "해 높이", value: sunAltitude != null ? (sunAltitude > 0 ? `약 ${Math.round(sunAltitude)}도` : "해가 졌어요") : "—", hint: "지금 시각으로 계산 · 해가 높을수록 햇빛이 곧게 닿아요" },
        { label: "제주시 기온", value: num(c?.temp, "℃"), hint: "식물과 사람은 기온·햇빛에 맞춰 스스로를 보호해요" },
        { label: "고산 자외선지수", value: num(uv?.index, "", 1), hint: uv?.observed_at ? `숫자가 클수록 햇빛 속 자외선이 강해요 (${uv.observed_at} · 기상청 API허브)` : "고산 관측값을 받지 못했어요" },
      ];
    },
  },
};

export function isLab(value: string): value is Lab {
  return (LAB_ORDER as string[]).includes(value);
}

/** 이 연구소의 미션들과, 미션에 적힌 진로(겹치지 않게). */
export function labMissions(lab: Lab) {
  return MISSIONS.filter((m) => m.lab === lab);
}
export function labCareers(lab: Lab): string[] {
  return [...new Set(labMissions(lab).map((m) => m.career))];
}
