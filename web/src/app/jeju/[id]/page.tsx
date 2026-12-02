// 제주 자연 교과서 한 장. 주소: /jeju/haenyeo-tide 등
import { notFound } from "next/navigation";
import ChapterView from "@/components/ChapterView";
import { CHAPTERS } from "@/data/jeju";

export function generateStaticParams() {
  return CHAPTERS.map((c) => ({ id: c.id }));
}

export default async function ChapterPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!CHAPTERS.some((c) => c.id === id)) notFound();
  return <ChapterView key={id} id={id} />;
}
