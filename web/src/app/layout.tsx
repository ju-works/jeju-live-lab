import type { Metadata } from "next";
import SiteNav from "@/components/SiteNav";
import "./globals.css";

export const metadata: Metadata = {
  title: "제주 라이브랩",
  description: "지금 이 순간 제주의 바다·한라산·하늘·우주 데이터로 배우는 어린이 과학 웹앱",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body className="pb-16 lg:pb-0 print:pb-0">
        <SiteNav />
        {children}
      </body>
    </html>
  );
}
