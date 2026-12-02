// 데모 데이터로 보여 줄 때 화면 위에 크게 알립니다. 지금 값처럼 보이지 않게 하기 위해서예요.
import type { JejuNow } from "@/lib/now";

export default function DemoBanner({ data }: { data: JejuNow | null }) {
  if (!data?.demo) return null;
  return (
    <p role="status" className="rounded-card border border-energy/40 bg-energy/10 px-3 py-2 text-sm print:hidden">
      <b>데모 화면이에요.</b> 서버에 닿지 못해서 {data.demo.recorded} 에 실제로 받은 공공데이터를 다시 보여 주고 있어요. 지금 제주의 값이 아니에요.
    </p>
  );
}
