// 탐구 미션 하나. 주소: /missions/wind-face 등
import { notFound } from "next/navigation";
import MissionView from "@/components/MissionView";
import { MISSIONS } from "@/data/missions";

export function generateStaticParams() {
  return MISSIONS.map((m) => ({ id: m.id }));
}

export default async function MissionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!MISSIONS.some((m) => m.id === id)) notFound();
  return <MissionView id={id} />;
}
