import type { NextConfig } from "next";

// 교재용으로 설정을 최소로 유지합니다. (수업 자료 jeju-hanbakwi 와 같은 설정)
const nextConfig: NextConfig = {
  // Tailwind CSS v4 를 Turbopack 에서 처리하는 설정
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
