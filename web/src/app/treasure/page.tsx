"use client";

// 내 보물 상자: 모은 귤과 열린 보상(이 기기 기록만, 상점 · 순위 없음).
import { Gift } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { KidCard, KidPage, KidTabs, PageHead } from "@/components/kid/KidUI";
import TopicCardCatalog from "@/components/TopicCardCatalog";
import { loadMateName } from "@/components/kid/MateName";
import { useProfileMate } from "@/hooks/useMate";
import { useProgress } from "@/hooks/useProgress";
import { checkPredictions, loadDiary, type DiaryEntry } from "@/lib/diary";
import { nextReward, opened, orangeCount, REWARDS } from "@/lib/oranges";
import { stampCount } from "@/lib/progress";

const TREASURE_CATALOG = [
  { slot: "catalog-treasure-challenge", title: "도전 보물", description: "오늘의 제주 값을 예측하고 도전에 성공해 귤을 모아요.", ratio: "card" },
  { slot: "catalog-treasure-note", title: "탐구 노트 보물", description: "하루의 관찰을 기록하면 새로운 보물에 가까워져요.", ratio: "card" },
  { slot: "catalog-treasure-prediction", title: "예측 맞히기", description: "바람·바다·하늘의 실제 값과 내 생각을 비교해요.", ratio: "card" },
  { slot: "catalog-treasure-streak", title: "꾸준한 기록", description: "이어진 탐구 기록을 모아 특별한 선물을 열어요.", ratio: "card" },
] as const;

export default function TreasurePage() {
  const p = useProgress();
  const mate = useProfileMate();
  const [diary, setDiary] = useState<DiaryEntry[]>([]);
  const [name, setName] = useState("");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDiary(loadDiary());
    setName(loadMateName());
  }, []);
  const n = orangeCount({ missions: stampCount(p, "mission"), diaryDates: diary.map((d) => d.date), hits: checkPredictions(diary).filter((c) => c.hit).length });
  const next = nextReward(n);
  const prevAt = [...REWARDS].reverse().find((r) => n >= r.at)?.at ?? 0;
  const pct = next ? Math.round(((n - prevAt) / (next.at - prevAt)) * 100) : 100;

  return (
    <KidPage>
      <PageHead icon={Gift} crew={mate} title="내 보물 상자" sub="도전 · 탐구 노트 · 예측 맞히기로 귤을 모아요. 이 기기에만 저장돼요." say="귤이 모이면 선물 상자가 열려!" mood="wow" />

      <KidTabs
        label="보물 상자 화면"
        tabs={[
          { id: "count", emoji: "🍊", label: "내 귤", panel: (
      <KidCard className="grid gap-3 print:hidden">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-5xl" aria-hidden="true">🍊</span>
            <p>
              <span className="text-sm text-muted">내가 모은 귤</span>
              <b className="block text-3xl">{n}개</b>
            </p>
          </div>
          <span className="rounded-full bg-[#fff3e6] px-3 py-1 text-xs font-bold text-[#e8621a]">
            열린 선물 {opened(n).length}/{REWARDS.length}개
          </span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-[#f1e6d8]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-[#ff8a3d] transition-all" style={{ width: `${pct}%` }} />
        </div>
        <p className="text-sm">{next ? <>다음 선물 <b>{next.emoji} {next.title}</b>까지 귤 <b>{next.at - n}개</b>!</> : "모든 선물을 열었어요! 🎉"}</p>
        <p className="text-xs text-muted">귤 얻기: 도전 1개 = 1 · 탐구 노트 하루 = 1 · 예측 맞힘 = +1 · 7일 연속 노트 = +3</p>
      </KidCard>
          ) },
          { id: "gifts", emoji: "🎁", label: "선물", panel: (
      <ul className="grid gap-3 sm:grid-cols-2 print:hidden">
        {REWARDS.map((r) => {
          const on = n >= r.at;
          return (
            <li key={r.at}>
              <KidCard className={`rise-in flex items-center gap-3 ${on ? "" : "opacity-55"}`}>
                <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-3xl ${on ? "bg-[#fff3e6]" : "bg-[#eee] grayscale"}`} aria-hidden="true">
                  {on ? r.emoji : "🔒"}
                </span>
                <span className="grid min-w-0 gap-0.5">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <b>{r.title}</b>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${on ? "bg-[#fff3e6] text-[#e8621a]" : "bg-[#f1e6d8] text-muted"}`}>
                      {on ? "달성!" : `앞으로 ${r.at - n}개`}
                    </span>
                  </span>
                  <span className="text-sm text-muted">{on ? r.text : `귤 ${r.at}개가 모이면 열려요`}</span>
                  {on && r.href && (
                    <Link href={r.href} className="text-sm font-bold text-[#e0661a]">
                      보러 가기 →
                    </Link>
                  )}
                  {on && r.at === 50 && (
                    <button type="button" onClick={() => window.print()} className="w-fit text-sm font-bold text-[#e0661a]">
                      인쇄 · PDF 저장 →
                    </button>
                  )}
                </span>
              </KidCard>
            </li>
          );
        })}
      </ul>
          ) },
        ]}
      />

      <TopicCardCatalog title="보물 상자 그림카드" items={TREASURE_CATALOG} />

      {/* 인쇄용 인증서(50개) */}
      {n >= 50 && (
        <section className="hidden print:grid print:place-items-center print:gap-4 print:p-16 print:text-center">
          <p className="text-4xl font-black">제주 미래 연구원 인증서</p>
          <p className="text-2xl">{name}</p>
          <p>오늘의 제주를 보고, 적고, 예측하며 귤 {n}개를 모았어요.</p>
          <p className="text-sm">제주 라이브랩 · JEJU LIVE LAB</p>
        </section>
      )}
    </KidPage>
  );
}
