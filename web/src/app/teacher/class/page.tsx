"use client";

// 선생님: 학급 코드 만들기 · 큰 화면에 코드 띄우기 · 우리 반 데이터 일기 모아 보기.
// 열쇠(teacher_key)는 코드를 만든 이 브라우저에만 저장됩니다. 아이 기록은 닉네임과 일기 칸뿐이에요.
import { MonitorPlay, School } from "lucide-react";
import Link from "next/link";
import { InlineIcon, KidTabs, WhereBar } from "@/components/kid/KidUI";
import { useCallback, useEffect, useState } from "react";
import { ClassTree } from "@/components/ClassTree";
import { GroupRoles } from "@/components/GroupRoles";
import { PraiseButtons } from "@/components/Praise";
import { VoteBoard } from "@/components/ClassVote";
import { createClass, deleteClassEntry, DEMO_ONLY, familyInvite, fetchClassDiary, type ClassDiary } from "@/lib/api";
import { classTable, loadTeacherClasses, prettyCode, saveTeacherClasses, skyTally, type TeacherClass } from "@/lib/classroom";
import { FEEL_CHOICES, PREDICT_CHOICES, SKY_CHOICES, shortDate } from "@/lib/diary";
import { num } from "@/lib/format";

export default function TeacherClassPage() {
  const [classes, setClasses] = useState<TeacherClass[]>([]);
  const [current, setCurrent] = useState<TeacherClass | null>(null);
  const [name, setName] = useState("");
  const [diary, setDiary] = useState<ClassDiary | null>(null);
  const [big, setBig] = useState(false);
  const [msg, setMsg] = useState("");
  const [day, setDay] = useState<string | null>(null);
  const [invites, setInvites] = useState<Record<string, string>>({}); // 별명 → 보호자 초대 코드(화면에만)

  useEffect(() => {
    const list = loadTeacherClasses();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setClasses(list);
    setCurrent(list[0] ?? null);
  }, []);

  const refresh = useCallback(async (c: TeacherClass | null) => {
    setDiary(null);
    if (!c) return;
    try {
      const d = await fetchClassDiary(c.code, c.key);
      setDiary(d);
      setMsg("");
      setDay(d.entries.length ? d.entries[d.entries.length - 1].date : null);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }, []);

  useEffect(() => {
    // 학급을 바꾸면 서버에서 그 반 일기를 새로 받습니다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh(current);
  }, [current, refresh]);

  const make = async () => {
    try {
      const made = await createClass(name);
      const c = { code: made.code, name: made.name, key: made.teacher_key };
      const list = [c, ...classes];
      setClasses(list);
      saveTeacherClasses(list);
      setCurrent(c);
      setName("");
      setMsg("학급 코드를 만들었어요. 이 브라우저에 열쇠가 저장돼서, 다른 컴퓨터에서는 이 반 일기를 볼 수 없어요.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  };

  const invite = async (nickname: string) => {
    if (!current) return;
    try {
      const r = await familyInvite(current.code, current.key, nickname);
      setInvites((m) => ({ ...m, [nickname]: r.invite }));
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  };

  const remove = async (nickname: string, date: string) => {
    if (!current || !window.confirm(`${nickname}의 ${shortDate(date)} 일기를 지울까요?`)) return;
    try {
      await deleteClassEntry(current.code, current.key, nickname, date);
      refresh(current);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  };

  useEffect(() => {
    if (!big) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setBig(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [big]);

  const table = diary ? classTable(diary.entries) : null;
  const dayEntries = diary && day ? diary.entries.filter((e) => e.date === day) : [];

  if (big && current) {
    return (
      <main className="fixed inset-0 z-50 grid place-items-center bg-basalt p-6 text-center text-white">
        <div className="grid gap-6">
          <p className="text-3xl">{current.name} 학급 코드</p>
          <p className="font-mono text-[18vw] font-bold leading-none tracking-widest">{prettyCode(current.code)}</p>
          <p className="text-2xl">📓 데이터 일기 → &ldquo;우리 반에 내기&rdquo;에 이 코드와 별명을 적어요</p>
          <button type="button" onClick={() => setBig(false)} className="mx-auto rounded-pill border border-white/40 px-5 py-2 text-lg">
            닫기 (Esc)
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto grid max-w-6xl gap-4 px-4 py-5">
      <WhereBar trail={[{ label: "선생님", href: "/teacher" }, { label: "학급 코드" }]} />
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold"><InlineIcon icon={School} size={24} />학급 코드 · 우리 반 데이터 일기</h1>
          <p className="text-sm text-muted">아이들은 로그인 없이 별명과 학급 코드로 일기를 내요. 진짜 이름·위치는 받지 않아요.</p>
        </div>
      </header>

      {DEMO_ONLY && <p className="rounded-card border border-energy/40 bg-energy/10 px-3 py-2 text-sm">데모 화면에서는 서버가 없어서 학급 코드를 쓸 수 없어요.</p>}

      {(classes.length > 0 || current || msg) && <section className="grid gap-3 rounded-card border border-line bg-surface p-4" aria-label="학급 고르기와 만들기">
        {classes.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="내 학급">
            {classes.map((c) => (
              <button
                key={c.code}
                type="button"
                aria-pressed={current?.code === c.code}
                onClick={() => setCurrent(c)}
                className={`rounded-pill border px-3 py-1.5 text-sm ${current?.code === c.code ? "border-ink bg-ink text-white" : "border-line"}`}
              >
                {c.name} <span className="font-mono text-xs opacity-75">{prettyCode(c.code)}</span>
              </button>
            ))}
          </div>
        )}
        {current && (
          <div className="flex flex-wrap items-center gap-3">
            <p className="font-mono text-3xl font-bold tracking-widest">{prettyCode(current.code)}</p>
            <button type="button" onClick={() => setBig(true)} className="rounded-pill border border-line px-3 py-1.5 text-sm">
              <InlineIcon icon={MonitorPlay} color="currentColor" />큰 화면에 코드 띄우기
            </button>
            <button type="button" onClick={() => refresh(current)} className="rounded-pill border border-line px-3 py-1.5 text-sm">
              ↻ 새로 받기
            </button>
          </div>
        )}
        {msg && (
          <p role="status" className="text-sm">
            {msg}
          </p>
        )}
      </section>}

      <KidTabs
        label="학급 코드 화면 나누기"
        tabs={[
          { id: "make", emoji: "🏫", label: "만들기", panel: (
            <>
              <section className="grid gap-3 rounded-card border border-line bg-surface p-4" aria-label="학급 만들기">
        <div className="flex flex-wrap items-end gap-2">
          <label className="grid gap-1 text-sm">
            새 학급 이름
            <input value={name} maxLength={20} onChange={(e) => setName(e.target.value)} placeholder="예: 4학년 2반" className="rounded-xl border border-line px-3 py-2" />
          </label>
          <button type="button" onClick={make} disabled={DEMO_ONLY} className="rounded-pill bg-ink px-4 py-2 font-bold text-white disabled:opacity-40">
            학급 코드 만들기
          </button>
        </div>
        </section>
        <Link href="/teacher/trip" className="w-fit rounded-full bg-[#2f3a8f] px-4 py-2 text-sm font-bold text-white">
          🚌 체험 날 카드(예측 → 놀람 → 모둠 발표) →
        </Link>
            </>
          ) },
          { id: "notes", emoji: "📓", label: "노트", panel: (
            <>
      {table && (
        <section className="grid gap-3" aria-labelledby="table-h">
          <h2 id="table-h" className="text-lg font-bold">
            우리 반 일기 ({table.rows.length}명 · {diary!.entries.length}편)
          </h2>
          {table.rows.length === 0 ? (
            <p className="rounded-card border border-dashed border-line bg-surface p-4 text-muted">아직 낸 일기가 없어요. 큰 화면에 코드를 띄워 주세요.</p>
          ) : (
            <div className="overflow-x-auto rounded-card border border-line bg-surface">
              <table className="w-full min-w-max text-sm">
                <thead>
                  <tr className="border-b border-line text-left">
                    <th className="p-2">별명</th>
                    {table.dates.slice(-7).map((d) => (
                      <th key={d} className="p-2">
                        <button type="button" onClick={() => setDay(d)} className={`underline-offset-2 ${day === d ? "font-bold underline" : ""}`}>
                          {shortDate(d)}
                        </button>
                      </th>
                    ))}
                    <th className="p-2">바람 예측</th>
                    <th className="p-2" title="보호자에게 학급 코드 · 별명과 함께 건네요">보호자 초대 코드</th>
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map((r) => (
                    <tr key={r.nickname} className="border-b border-line last:border-0">
                      <td className="p-2 font-bold">{r.nickname}</td>
                      {table.dates.slice(-7).map((d) => {
                        const e = r.days[d];
                        return (
                          <td key={d} className="p-2" title={e?.note || undefined}>
                            {e ? (SKY_CHOICES.find((s) => s.key === e.sky)?.emoji ?? "✏️") : <span className="text-muted">·</span>}
                            {e?.demo && <span className="ml-1 text-[10px] text-muted">데모</span>}
                          </td>
                        );
                      })}
                      <td className="p-2 font-mono">{r.checks ? `${r.hits}/${r.checks}` : "—"}</td>
                      <td className="p-2">
                        {invites[r.nickname] ? (
                          <b className="font-mono tracking-wider">{invites[r.nickname]}</b>
                        ) : (
                          <button type="button" onClick={() => invite(r.nickname)} className="rounded-full bg-[#eef0f8] px-3 py-1 text-xs font-bold text-[#2f3a8f]">
                            만들기
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {day && dayEntries.length > 0 && (
            <div className="grid gap-2 rounded-card border border-line bg-surface p-4">
              <h3 className="font-bold">{shortDate(day)} 우리 반이 본 제주</h3>
              <p className="text-sm">
                그날 값: 기온 {num(dayEntries[0].values.temp, "℃")} · 바람 {num(dayEntries[0].values.wind, " m/s")} · 한라산 {num(dayEntries[0].values.hallasan_temp, "℃")}
              </p>
              <p className="text-sm">
                하늘 고른 수: {skyTally(dayEntries, day).map((s) => `${s.emoji} ${s.label} ${s.n}명`).join(" · ") || "—"}
                <span className="text-muted"> — 같은 하늘을 다르게 본 친구가 있다면 이야깃거리예요.</span>
              </p>
              <ul className="grid gap-1 text-sm">
                {dayEntries.map((e) => (
                  <li key={e.nickname} className="flex flex-wrap items-center gap-x-2">
                    <b>{e.nickname}</b>
                    <span>{FEEL_CHOICES.find((f) => f.key === e.feel)?.emoji ?? ""}</span>
                    <span className="min-w-0 flex-1">{e.note ? `“${e.note}”` : <span className="text-muted">(한 줄 생각 없음)</span>}</span>
                    {e.predict_wind && <span className="text-xs text-muted">내일 바람: {PREDICT_CHOICES.find((p) => p.key === e.predict_wind)?.label}</span>}
                    {current && <PraiseButtons code={current.code} teacherKey={current.key} nickname={e.nickname} date={e.date} />}
                    <button type="button" onClick={() => remove(e.nickname, e.date)} className="text-xs text-muted underline">
                      지우기
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
              {!table && <p className="rounded-card border border-dashed border-line bg-surface p-4 text-muted">위에서 학급을 먼저 골라 주세요.</p>}
            </>
          ) },
          { id: "vote", emoji: "🗳️", label: "투표", panel: current ? <VoteBoard code={current.code} /> : <p className="rounded-card border border-dashed border-line bg-surface p-4 text-muted">위에서 학급을 먼저 골라 주세요.</p> },
          { id: "tree", emoji: "🌳", label: "나무", panel: current ? <ClassTree code={current.code} big /> : <p className="rounded-card border border-dashed border-line bg-surface p-4 text-muted">위에서 학급을 먼저 골라 주세요.</p> },
          { id: "roles", emoji: "👥", label: "모둠 역할", panel: <GroupRoles /> },
        ]}
      />
    </main>
  );
}
