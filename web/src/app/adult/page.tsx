"use client";

// 어른 메뉴: 어른 확인을 지나면 선생님 · 보호자 중 고르고 시작해요. 회원가입 없이 고른 역할만 이 기기에 저장해요.
// - 선생님: 학급 코드 만들기 · 관리(/teacher/class), 오늘 데이터 학습지(/teacher)
// - 보호자: 학급 코드 + 아이 별명 + 선생님께 받은 초대 코드로 우리 아이 탐구 노트 보기(/adult/family)
import { ChevronRight, GraduationCap, HeartHandshake, Lock, Printer, School } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { KidCard, KidPage, KidTabs, PageHead, WhereBar } from "@/components/kid/KidUI";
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
  const [tab, setTab] = useState(0);

  useEffect(() => {
    // 이 기기에 저장된 역할이라 화면이 뜬 뒤에 읽어요.
    const r = loadRole();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRole(r);
    setTab(r === "guardian" ? 1 : 0);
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
      <PageHead icon={Lock} title="어른 메뉴" sub="역할을 고르면 이 기기에만 저장돼요." say="선생님이세요, 보호자세요?" mood="think" />

      {now && (
        <KidCard className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 sm:flex">
          <span className="grid h-10 w-10 place-items-center rounded-full" style={{ background: now.bg, color: now.color }}>
            <now.icon size={20} aria-hidden="true" />
          </span>
          <p className="min-w-0 text-sm sm:flex-1 sm:text-base">
            <b>{now.id === "teacher" ? "선생님" : "보호자"}</b>으로 이용 중이에요 <span className="block truncate text-xs text-muted sm:inline sm:text-sm">{summary}</span>
          </p>
          <Link href={now.href} className="min-h-10 rounded-full px-4 py-2 text-center text-sm font-bold text-white" style={{ background: now.color }}>
            이어서 하기
          </Link>
          <button type="button" onClick={reset} className="min-h-10 rounded-full bg-white px-4 py-2 text-sm font-bold shadow-sm">
            다른 역할
          </button>
        </KidCard>
      )}

      <KidTabs
        label="어른 역할"
        value={tab}
        onChange={setTab}
        tabs={ROLES.map((r) => ({
          id: r.id,
          label: r.id === "teacher" ? "선생님" : "보호자",
          emoji: r.id === "teacher" ? "🏫" : "💛",
          panel: (
            <div className="grid gap-3">
            <button
              type="button"
              onClick={() => start(r)}
              className={`grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-[28px] bg-white p-4 text-left shadow-[0_8px_30px_rgba(28,35,39,0.08)] transition hover:-translate-y-0.5 sm:p-5 ${role === r.id ? "ring-[3px]" : ""}`}
              style={role === r.id ? { ["--tw-ring-color" as string]: r.color } : undefined}
            >
              <span className="grid h-12 w-12 place-items-center rounded-full sm:h-14 sm:w-14" style={{ background: r.bg, color: r.color }}>
                <r.icon size={26} aria-hidden="true" />
              </span>
              <b className="text-lg sm:text-xl" style={{ color: r.color }}>
                {r.title}
              </b>
              <ul className="col-span-2 grid gap-1.5 text-sm leading-snug text-muted sm:ml-[4.25rem]">
                {r.lines.map((l) => (
                  <li key={l} className="flex gap-2"><span aria-hidden="true" style={{ color: r.color }}>●</span><span>{l}</span></li>
                ))}
              </ul>
              <span className="col-span-2 mt-1 flex min-h-11 items-center justify-center gap-1 rounded-full px-5 font-bold text-white sm:ml-[4.25rem] sm:w-fit" style={{ background: r.color }}>
                시작하기 <ChevronRight size={18} aria-hidden="true" />
              </span>
            </button>
            {role === "teacher" && r.id === "teacher" && (
              <KidCard className="grid gap-2 sm:grid-cols-2">
                <Link href="/teacher/class" className="flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-[#eef0f8] px-3 py-2 text-center text-sm font-bold text-[#2f3a8f]">
                  <School size={16} aria-hidden="true" /> 학급 코드 · 우리 반 노트
                </Link>
                <Link href="/teacher" className="flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-[#eef0f8] px-3 py-2 text-center text-sm font-bold text-[#2f3a8f]">
                  <Printer size={16} aria-hidden="true" /> 오늘 데이터 학습지 · 큰 화면 수업
                </Link>
              </KidCard>
            )}
            </div>
          ),
        }))}
      />
    </KidPage>
  );
}
