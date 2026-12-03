// 어른 메뉴(역할 고르기 · 보호자 화면) 앞에도 어른 확인 문을 둡니다.
import AdultGate from "@/components/AdultGate";

export default function AdultLayout({ children }: { children: React.ReactNode }) {
  return <AdultGate>{children}</AdultGate>;
}
