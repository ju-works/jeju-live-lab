import type { NextConfig } from "next";

// 교재용으로 설정을 최소로 유지합니다. (수업 자료 jeju-hanbakwi 와 같은 설정)
const nextConfig: NextConfig = {
  // 개발할 때만: 안드로이드 에뮬레이터(내 컴퓨터 = 10.0.2.2)의 앱 안 3D 화면이 개발 서버를 쓸 수 있게 허용.
  // 이게 없으면 개발 서버가 막아서 "3D 화면을 준비하는 중이에요..." 에서 멈춤. 배포(build)에는 영향 없음
  allowedDevOrigins: ["10.0.2.2"],
  // 개발 서버 왼쪽 아래 "N" 단추가 3D 아래 판(에너지 단추)을 가려서 끔. 배포에는 원래 없음
  devIndicators: false,
  // Tailwind CSS v4 를 Turbopack 에서 처리하는 설정
  turbopack: {
    // 다른 작업 폴더의 패키지를 연결한 로컬 환경에서만 공통 상위 경로를 지정합니다.
    root: process.env.TURBOPACK_ROOT || process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
