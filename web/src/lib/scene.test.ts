import { describe, expect, it } from "vitest";
import { lngLatToModel, SIZE_X } from "@/lib/jejuModel";
import {
  bearingDeg,
  cloudAmount,
  cloudDrift,
  compassName,
  daynessFromSun,
  distanceKm,
  hasSnow,
  issAboveJeju,
  issElevationDeg,
  JEJU,
  moonPhase,
  tideToSeaY,
  windToSpin,
} from "@/lib/scene";

describe("windToSpin", () => {
  it("데이터가 없으면 멈춰 있어요(가짜로 돌리지 않음)", () => {
    expect(windToSpin(null)).toBe(0);
  });
  it("바람이 셀수록 빨리 돌아요", () => {
    expect(windToSpin(9)).toBeGreaterThan(windToSpin(5));
    expect(windToSpin(2.6)).toBeLessThan(windToSpin(4));
  });
  it("아주 센 바람에도 한도가 있어요", () => {
    expect(windToSpin(40)).toBe(8);
  });
});

describe("tideToSeaY", () => {
  it("밀물(높은 조위)이면 바다가 올라와요", () => {
    expect(tideToSeaY(230)).toBeGreaterThan(tideToSeaY(90));
  });
  it("데이터가 없으면 기본 높이", () => {
    expect(tideToSeaY(null)).toBe(0);
  });
});

describe("hasSnow", () => {
  it("영하일 때만 눈을 덮어요", () => {
    expect(hasSnow(-2)).toBe(true);
    expect(hasSnow(6.3)).toBe(false);
    expect(hasSnow(null)).toBe(false);
  });
});

describe("거리와 방향", () => {
  it("제주에서 서울까지 약 450km, 북쪽", () => {
    const seoul = { lat: 37.5665, lng: 126.978 };
    expect(distanceKm(JEJU, seoul)).toBeGreaterThan(420);
    expect(distanceKm(JEJU, seoul)).toBeLessThan(480);
    expect(compassName(bearingDeg(JEJU, seoul))).toBe("북");
  });
  it("우주 집이 바로 위면 하늘 위, 지구 반대편이면 아님", () => {
    expect(issAboveJeju({ lat: 33, lon: 127, altitude_km: 420 })).toBe(true);
    expect(issAboveJeju({ lat: 34.3, lon: -99.1, altitude_km: 416.8 })).toBe(false);
  });
});

describe("하늘 계산", () => {
  it("바로 위의 우주 집은 거의 90도", () => {
    expect(issElevationDeg({ lat: JEJU.lat, lon: JEJU.lng, altitude_km: 420 })).toBeGreaterThan(89);
  });
  it("해가 높으면 낮, 지평선 아래 6도보다 낮으면 밤", () => {
    expect(daynessFromSun(30)).toBe(1);
    expect(daynessFromSun(-10)).toBe(0);
  });
  it("달 나이 약 14.8일이면 보름(위상 0.5)", () => {
    expect(moonPhase(14.765)).toBeCloseTo(0.5, 2);
    expect(moonPhase(22.2)).toBeGreaterThan(0.5); // 하현 쪽
  });
});

describe("lngLatToModel", () => {
  it("모델의 서쪽 끝은 -SIZE_X/2", () => {
    expect(lngLatToModel(126.08, 33.36).x).toBeCloseTo(-SIZE_X / 2);
  });
  it("한라산은 모델 가운데 근처", () => {
    const { x } = lngLatToModel(JEJU.lng, JEJU.lat);
    expect(Math.abs(x)).toBeLessThan(1);
  });
});

describe("구름", () => {
  it("흐림 > 구름많음 > 맑음, 데이터 없으면 구름 없음", () => {
    expect(cloudAmount(4)).toBeGreaterThan(cloudAmount(3));
    expect(cloudAmount(3)).toBeGreaterThan(cloudAmount(1));
    expect(cloudAmount(null)).toBe(0);
  });
  it("서풍(270°)이 불면 구름은 동쪽(+x)으로 가요", () => {
    const drift = cloudDrift(270, 5);
    expect(drift.x).toBeGreaterThan(0);
    expect(Math.abs(drift.z)).toBeLessThan(1e-9);
    expect(cloudDrift(null, 5)).toEqual({ x: 0, z: 0 });
  });
});
