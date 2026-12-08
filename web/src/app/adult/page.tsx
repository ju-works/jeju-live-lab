"use client";

import { ChevronRight, GraduationCap, HeartHandshake, Lock, MessageSquare, MonitorPlay, Printer, School } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { IconDot, KidCard, KidPage, WhereBar } from "@/components/kid/KidUI";
import { saveRole, type AdultRole } from "@/lib/classroom";
import { loadDiary } from "@/lib/diary";
import { loadPlayLog, stampCount } from "@/lib/progress";
import { useProgress } from "@/hooks/useProgress";

type MenuItem = { title: string; description: string; href: string; icon: typeof School; role?: AdultRole };

const support: MenuItem[] = [
  { title: "오늘 데이터 학습지 만들기", description: "학년과 활동을 골라 오늘 제주의 관측값이 담긴 학습지를 만들어요.", href: "/teacher", icon: Printer },
  { title: "큰 화면 수업 모드", description: "자연 도감에서 주제를 열고 큰 화면으로 함께 탐구해요.", href: "/jeju", icon: MonitorPlay },
];

const records: MenuItem[] = [
  { title: "학급 코드 · 우리 반 탐구 노트", description: "학급 코드를 만들고 아이들이 낸 탐구 노트를 모아 봐요.", href: "/teacher/class", icon: School, role: "teacher" },
  { title: "우리 아이 탐구 노트", description: "학급 코드, 아이 별명, 초대 코드로 우리 아이의 기록을 봐요.", href: "/adult/family", icon: HeartHandshake, role: "guardian" },
];

const board: MenuItem = {
  title: "제안·요청 게시판",
  description: "제주 라이브랩 운영팀에 기능 제안, 오류 신고, 콘텐츠 요청을 전달해요.",
  href: "/adult/board",
  icon: MessageSquare,
};

function MenuCard({ item }: { item: MenuItem }) {
  const role = item.role;
  return (
    <Link href={item.href} onClick={role ? () => saveRole(role) : undefined} className="block rounded-[28px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2f3a8f]">
      <KidCard className="grid h-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 !p-4">
        <span className="grid h-11 w-11 place-items-center rounded-full bg-[#eef0f8] text-[#2f3a8f]">
          <item.icon size={22} aria-hidden="true" />
        </span>
        <span className="grid gap-1">
          {role && <span className="text-xs font-bold text-muted">{role === "teacher" ? "선생님" : "보호자"}</span>}
          <b className="text-base leading-snug text-[#2f3a8f]">{item.title}</b>
          <span className="text-sm leading-relaxed text-muted">{item.description}</span>
        </span>
        <ChevronRight size={18} className="text-[#2f3a8f]" aria-hidden="true" />
      </KidCard>
    </Link>
  );
}

export default function AdultPage() {
  const [notice, setNotice] = useState("");
  const progress = useProgress();

  const diary = typeof window === "undefined" ? [] : loadDiary();
  const playLog = typeof window === "undefined" ? [] : loadPlayLog();
  const latest = diary[diary.length - 1];
  const activitySummary = latest
    ? `${latest.date} 기록에서 아이는 데이터 일기에 ${latest.sky ? "하늘 관찰" : "제주 데이터 관찰"}을 남겼고${latest.note ? `, “${latest.note}”라는 생각을 적었어요` : " 있어요"}. 바람 예측은 ${latest.predict_wind ? "남겨 두었고" : "아직 없으며"}, 자연 도감 ${stampCount(progress, "chapter")}개와 도전 ${stampCount(progress, "mission")}개, 놀이 ${stampCount(progress, "play")}개를 진행했습니다. ${latest.values.wind != null ? `기록 당시 바람은 ${latest.values.wind} m/s였어요.` : "관측값이 없는 항목은 비워 두었어요."}`
    : `오늘 아이의 데이터 일기 기록은 아직 없어요. 자연 도감 ${stampCount(progress, "chapter")}개, 도전 ${stampCount(progress, "mission")}개, 놀이 ${stampCount(progress, "play")}개를 진행했고, 놀이터 기록은 ${playLog.length}건이에요. 오늘 관찰한 값과 생각을 한 줄 남겨 보면 좋아요.`;

  const copyNotice = async () => {
    try { await navigator.clipboard.writeText(activitySummary); setNotice("클립보드에 복사했어요."); }
    catch { setNotice("복사하지 못했어요. 문장을 길게 눌러 복사해 주세요."); }
  };

  return (
    <KidPage me={false}>
      <WhereBar trail={[{ label: "어른 메뉴", icon: Lock }]} back="/" />
      <header className="flex items-start gap-3">
        <IconDot icon={GraduationCap} size={30} />
        <div className="grid min-w-0 gap-1">
          <h1 className="text-lg font-extrabold">선생님 · 보호자 공간</h1>
          <p className="text-sm text-muted">아이들의 탐구와 학습을 지원해요.</p>
        </div>
      </header>

      <section aria-labelledby="adult-support" className="grid gap-3">
        <h2 id="adult-support" className="text-lg font-extrabold">탐구 및 학습 지원 <span className="text-xs font-medium text-muted">선생님·보호자 공통</span></h2>
        <div className="grid gap-3 sm:grid-cols-2">{support.map((item) => <MenuCard key={item.href} item={item} />)}</div>
      </section>

      <section aria-labelledby="adult-records" className="grid gap-3">
        <h2 id="adult-records" className="text-lg font-extrabold">탐구 기록 관리 <span className="text-xs font-medium text-muted">역할별 이용</span></h2>
        <div className="grid gap-3 sm:grid-cols-2">{records.map((item) => <MenuCard key={item.href} item={item} />)}</div>
        <KidCard className="!p-4">
          <details>
            <summary className="cursor-pointer font-bold">알림장·활동 요약</summary>
            <p className="mt-2 text-sm leading-relaxed">{activitySummary}</p>
            <button type="button" onClick={() => void copyNotice()} className="mt-2 min-h-10 rounded-full bg-[#fff3e6] px-4 py-2 text-sm font-bold text-[#a94e16]">클립보드 복사</button>
            {notice && <p role="status" className="mt-1 text-xs text-muted">{notice}</p>}
          </details>
        </KidCard>
        <p className="text-xs leading-relaxed text-muted">아이는 로그인 없이 별명 + 학급 코드만 써요. 이름 · 위치는 받지 않아요.</p>
      </section>

      <section aria-labelledby="adult-service" className="grid gap-3">
        <h2 id="adult-service" className="text-lg font-extrabold">서비스 이용 및 의견</h2>
        <MenuCard item={board} />
      </section>
    </KidPage>
  );
}
