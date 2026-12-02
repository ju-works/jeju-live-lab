// 선생님 화면들(/teacher, /teacher/class) 앞에 어른 확인 문을 둡니다.
import AdultGate from "@/components/AdultGate";

export default function TeacherLayout({ children }: { children: React.ReactNode }) {
  return <AdultGate>{children}</AdultGate>;
}
