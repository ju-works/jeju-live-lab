// 연구소 한 곳. 주소: /labs/energy · /labs/space · /labs/earth · /labs/bio
import { notFound } from "next/navigation";
import LabView from "@/components/LabView";
import { isLab, LAB_ORDER } from "@/lib/labs";

export function generateStaticParams() {
  return LAB_ORDER.map((lab) => ({ lab }));
}

export default async function LabPage({ params }: { params: Promise<{ lab: string }> }) {
  const { lab } = await params;
  if (!isLab(lab)) notFound();
  return <LabView lab={lab} />;
}
