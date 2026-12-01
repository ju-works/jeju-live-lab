"use client";

// 3D 장면은 브라우저에서만 돌아가고 용량도 커서, 필요할 때만 불러옵니다(수업 자료와 같은 방법).
import dynamic from "next/dynamic";

export type { Quality } from "@/components/JejuScene";

const JejuSceneView = dynamic(() => import("@/components/JejuScene"), {
  ssr: false,
  loading: () => (
    <p role="status" className="flex h-full items-center justify-center text-sm text-muted">
      3D 화면을 준비하는 중이에요...
    </p>
  ),
});

export default JejuSceneView;
