// 큰 화면 수업: 탐구 미션 한 개. 주소: /lesson/mission/e01
import { notFound } from "next/navigation";
import LessonView from "@/components/LessonView";
import { MISSIONS } from "@/data/missions";

export function generateStaticParams() {
  return MISSIONS.map((m) => ({ id: m.id }));
}

export default async function MissionLessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!MISSIONS.some((m) => m.id === id)) notFound();
  return <LessonView kind="mission" id={id} />;
}
