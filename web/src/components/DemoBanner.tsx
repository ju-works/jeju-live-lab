// 데모 데이터로 보여 줄 때 화면 위에 크게 알립니다. 지금 값처럼 보이지 않게 하기 위해서예요.
import { API_URL, DEMO_ONLY } from "@/lib/api";
import type { JejuNow } from "@/lib/now";

/** 왜 데모로 보이는지 한 줄(고치는 법 포함). */
export function demoReason(): string {
  return DEMO_ONLY
    ? "이유: 데모 모드(NEXT_PUBLIC_DEMO=1)로 켜져 있어요. 실제 값을 보려면 web/.env.local 에서 이 줄을 지우고 웹을 다시 켜요."
    : `이유: 서버(${API_URL})에 닿지 못했어요. 서버를 켰는지(port 8100), api/.env 에 DATA_GO_KR_KEY 가 있는지 확인해요.`;
}

export default function DemoBanner({ data }: { data: JejuNow | null }) {
  if (!data?.demo) return null;
  return (
    <details role="status" className="rounded-card border border-energy/40 bg-energy/10 px-3 py-2 text-sm print:hidden">
      <summary className="cursor-pointer">
        <b>데모 화면이에요</b> · {data.demo.recorded} 실제 공공데이터 (지금 값 아님) <span className="text-xs underline">이유 보기</span>
      </summary>
      <p className="pt-1 text-xs text-muted">서버에 닿지 못해서 그날 실제로 받은 값을 다시 보여 주고 있어요. {demoReason()}</p>
    </details>
  );
}
