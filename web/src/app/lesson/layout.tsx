// 큰 화면 수업(/lesson)은 선생님이 쓰는 화면이라 어른 확인 문을 둡니다(실수 막기, 이 기기에 기억).
import AdultGate from "@/components/AdultGate";

export default function LessonLayout({ children }: { children: React.ReactNode }) {
  return <AdultGate>{children}</AdultGate>;
}
