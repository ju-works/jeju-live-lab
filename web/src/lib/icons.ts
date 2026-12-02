// 화면에서 쓰는 선 아이콘 표(lucide). 데이터 파일의 이모지는 그대로 두고, 메뉴 · 단추 · 작은 표시는 이 아이콘으로 보여 줍니다.
import { House, Moon, Mountain, Satellite, Sprout, Trees, Waves, Zap, type LucideIcon } from "lucide-react";
import type { Layer } from "@/data/jeju";
import type { Lab } from "@/data/missions";

export const LAYER_ICON: Record<Layer, LucideIcon> = {
  space: Satellite,
  sky: Moon,
  hallasan: Mountain,
  midland: Trees,
  coast: House,
  sea: Waves,
};

export const LAB_ICON: Record<Lab, LucideIcon> = {
  energy: Zap,
  space: Satellite,
  earth: Waves,
  bio: Sprout,
};
