// 해 높이(도). 관측 데이터가 아니라 시각과 제주 좌표로 계산하는 값입니다(suncalc).
import SunCalc from "suncalc";
import { JEJU } from "@/lib/scene";

export function sunAltitudeAt(at: string | Date): number | null {
  const date = typeof at === "string" ? new Date(at) : at;
  if (Number.isNaN(date.getTime())) return null;
  return (SunCalc.getPosition(date, JEJU.lat, JEJU.lng).altitude * 180) / Math.PI;
}
