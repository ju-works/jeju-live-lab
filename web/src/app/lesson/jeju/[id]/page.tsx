// 큰 화면 수업: 제주 자연 교과서 한 장. 주소: /lesson/jeju/haenyeo-tide
import { notFound } from "next/navigation";
import LessonView from "@/components/LessonView";
import { CHAPTERS } from "@/data/jeju";

export function generateStaticParams() {
  return CHAPTERS.map((c) => ({ id: c.id }));
}

export default async function ChapterLessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!CHAPTERS.some((c) => c.id === id)) notFound();
  return <LessonView kind="jeju" id={id} />;
}
