"use client";

// 어른 메뉴: 어른 확인을 지나면 선생님 · 보호자 중 고르고 시작해요. 회원가입 없이 고른 역할만 이 기기에 저장해요.
// - 선생님: 학급 코드 만들기 · 관리(/teacher/class), 오늘 데이터 학습지(/teacher)
// - 보호자: 학급 코드 + 아이 별명 + 선생님께 받은 초대 코드로 우리 아이 탐구 노트 보기(/adult/family)
import { ChevronRight, GraduationCap, HeartHandshake, Lock, Printer, School } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { KidCard, KidPage, PageHead, WhereBar } from "@/components/kid/KidUI";
import { loadFamily, loadRole, loadTeacherClasses, saveRole, type AdultRole } from "@/lib/classroom";

const ROLES: { id: AdultRole; title: string; icon: typeof School; color: string; bg: string; lines: string[]; href: string }[] = [
  {
    id: "teacher",
    title: "선생님으로 시작하기",
    icon: GraduationCap,
    color: "#2f3a8f",
    bg: "#eef0f8",
    lines: ["학급 코드 만들기 · 관리, 우리 반 탐구 노트 모아 보기", "아이마다 보호자 초대 코드 만들기", "오늘 데이터 학습지 · 큰 화면 수업"],
    href: "/teacher/class",
  },
  {
    id: "guardian",
    title: "보호자로 시작하기",
    icon: HeartHandshake,
    color: "#e8621a",
    bg: "#fff3e6",
    lines: ["학급 코드 · 아이 별명 · 초대 코드 입력", "우리 아이가 낸 탐구 노트만 볼 수 있어요", "아이 이름 · 연락처는 받지 않아요"],
    href: "/adult/family",
  },
];

export default function AdultPage() {
  const router = useRouter();
  const [role, setRole] = useState<AdultRole | null>(null);
  const [summary, setSummary] = useState("");

  useEffect(() => {
    // 이 기기에 저장된 역할이라 화면이 뜬 뒤에 읽어요.
    const r = loadRole();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRole(r);
    if (r === "teacher") setSummary(`이 기기의 학급 ${loadTeacherClasses().length}개`);
    if (r === "guardian") {
      const f = loadFamily();
      setSummary(f ? `${f.name} · ${f.nickname}` : "아직 연결한 아이가 없어요");
    }
  }, []);

  const start = (r: (typeof ROLES)[number]) => {
    saveRole(r.id);
    router.push(r.href);
  };
  const reset = () => {
    saveRole(null);
    setRole(null);
    setSummary("");
  };
  const now = ROLES.find((r) => r.id === role);

  return (
    <KidPage me={false}>
      <WhereBar trail={[{ label: "어른 메뉴", icon: Lock }]} back="/" />
      <PageHead icon={Lock} title="어른 메뉴" sub="회원가입 없이 역할만 고르면 돼요. 고른 역할은 이 기기에만 저장돼요." say="선생님이세요, 보호자세요?" mood="think" />

      {now && (
        <KidCard className="flex flex-wrap items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-full" style={{ background: now.bg, color: now.color }}>
            <now.icon size={20} aria-hidden="true" />
          </span>
          <p className="min-w-0 flex-1">
            <b>{now.id === "teacher" ? "선생님" : "보호자"}</b>으로 로그인돼 있어요 <span className="text-sm text-muted">· {summary}</span>
          </p>
          <Link href={now.href} className="rounded-full px-4 py-1.5 text-sm font-bold text-white" style={{ background: now.color }}>
            이어서 하기
          </Link>
          <button type="button" onClick={reset} className="rounded-full bg-white px-4 py-1.5 text-sm font-bold shadow-sm">
            역할 바꾸기(로그아웃)
          </button>
        </KidCard>
      )}

      <ul className="grid gap-4 md:grid-cols-2">
        {ROLES.map((r) => (
          <li key={r.id}>
            <button
              type="button"
              onClick={() => start(r)}
              className={`grid h-full w-full content-start gap-3 rounded-[28px] bg-white p-5 text-left shadow-[0_8px_30px_rgba(28,35,39,0.08)] transition hover:-translate-y-0.5 ${role === r.id ? "ring-[3px]" : ""}`}
              style={role === r.id ? { ["--tw-ring-color" as string]: r.color } : undefined}
            >
              <span className="grid h-14 w-14 place-items-center rounded-full" style={{ background: r.bg, color: r.color }}>
                <r.icon size={28} aria-hidden="true" />
              </span>
              <b className="text-xl" style={{ color: r.color }}>
                {r.title}
              </b>
              <ul className="grid gap-1 text-sm text-muted">
                {r.lines.map((l) => (
                  <li key={l}>· {l}</li>
                ))}
              </ul>
              <span className="mt-1 flex min-h-12 w-fit items-center gap-1 rounded-full px-5 font-bold text-white" style={{ background: r.color }}>
                시작하기 <ChevronRight size={18} aria-hidden="true" />
              </span>
            </button>
          </li>
        ))}
      </ul>

      {role === "teacher" && (
        <KidCard className="flex flex-wrap gap-2">
          <Link href="/teacher/class" className="flex items-center gap-1.5 rounded-full bg-[#eef0f8] px-4 py-2 text-sm font-bold text-[#2f3a8f]">
            <School size={16} aria-hidden="true" /> 학급 코드 · 우리 반 노트
          </Link>
          <Link href="/teacher" className="flex items-center gap-1.5 rounded-full bg-[#eef0f8] px-4 py-2 text-sm font-bold text-[#2f3a8f]">
            <Printer size={16} aria-hidden="true" /> 오늘 데이터 학습지 · 큰 화면 수업
          </Link>
        </KidCard>
      )}
    </KidPage>
  );
}
