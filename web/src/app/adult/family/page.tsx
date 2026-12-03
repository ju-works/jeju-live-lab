"use client";

// 보호자 화면: 학급 코드 + 아이 별명 + 선생님께 받은 초대 코드로, 우리 아이가 '우리 반에 내기'로 낸 탐구 노트만 봐요.
// 회원가입 없이 연결 정보만 이 기기에 저장해요(아이 이름 · 연락처 · 위치는 받지 않음).
import { HeartHandshake, Lock, Unlink } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { KidCard, KidPage, PageHead, WhereBar } from "@/components/kid/KidUI";
import { DEMO_ONLY, fetchFamilyDiary } from "@/lib/api";
import { loadFamily, prettyCode, saveFamily, saveRole, type FamilyLink } from "@/lib/classroom";
import { FEEL_CHOICES, PREDICT_CHOICES, SKY_CHOICES, checkPredictions, shortDate, type DiaryEntry } from "@/lib/diary";
import { num } from "@/lib/format";

export default function FamilyPage() {
  const [link, setLink] = useState<FamilyLink | null>(null);
  const [form, setForm] = useState({ code: "", nickname: "", invite: "" });
  const [entries, setEntries] = useState<DiaryEntry[] | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const open = useCallback(async (code: string, nickname: string, invite: string) => {
    setBusy(true);
    setMsg("");
    try {
      const d = await fetchFamilyDiary(code, nickname, invite);
      const l = { code: d.code, name: d.name, nickname: d.nickname, invite };
      saveFamily(l);
      saveRole("guardian");
      setLink(l);
      setEntries(d.entries);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    // 저장해 둔 연결이 있으면 바로 열어요.
    const l = loadFamily();
    if (l) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setForm({ code: l.code, nickname: l.nickname, invite: l.invite });
      open(l.code, l.nickname, l.invite);
    }
  }, [open]);

  const unlink = () => {
    saveFamily(null);
    setLink(null);
    setEntries(null);
    setForm({ code: "", nickname: "", invite: "" });
  };

  const list = entries ? [...entries].sort((a, b) => b.date.localeCompare(a.date)) : [];
  const checks = entries ? checkPredictions([...entries].sort((a, b) => a.date.localeCompare(b.date))) : [];

  return (
    <KidPage me={false}>
      <WhereBar trail={[{ label: "어른 메뉴", href: "/adult", icon: Lock }, { label: "보호자" }]} />
      <PageHead icon={HeartHandshake} title="우리 아이 탐구 노트" sub="아이가 '우리 반에 내기'로 낸 기록만 보여요. 연결 정보는 이 기기에만 저장돼요." say="오늘 아이가 본 하늘, 같이 이야기해 봐요!" />

      {DEMO_ONLY && <p className="rounded-[20px] bg-white/95 px-4 py-2 text-sm shadow-sm">지금은 데모 화면이라 서버에 연결되지 않아요. 서버를 켜면 볼 수 있어요.</p>}

      {!link ? (
        <KidCard className="grid gap-3">
          <h2 className="text-lg font-extrabold">아이와 연결하기</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!busy) open(form.code, form.nickname, form.invite);
            }}
            className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end"
          >
            <label className="grid gap-1 text-sm">
              학급 코드
              <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="ABC-DEF" className="w-full min-w-0 rounded-2xl border border-[#f1e6d8] px-3 py-2 font-mono uppercase" />
            </label>
            <label className="grid gap-1 text-sm">
              아이 별명(학급에 낸 그대로)
              <input value={form.nickname} maxLength={10} onChange={(e) => setForm({ ...form, nickname: e.target.value })} placeholder="예: 바람돌이" className="w-full min-w-0 rounded-2xl border border-[#f1e6d8] px-3 py-2" />
            </label>
            <label className="grid gap-1 text-sm">
              초대 코드(선생님께 받은 것)
              <input value={form.invite} onChange={(e) => setForm({ ...form, invite: e.target.value })} placeholder="ABCD-EFGH" className="w-full min-w-0 rounded-2xl border border-[#f1e6d8] px-3 py-2 font-mono uppercase" />
            </label>
            <button type="submit" disabled={busy} className="min-h-11 rounded-full bg-[#ff8a3d] px-5 font-bold text-white disabled:opacity-50">
              {busy ? "확인 중…" : "연결하기"}
            </button>
          </form>
          {msg && (
            <p role="status" className="text-sm font-bold text-[#d64545]">
              {msg}
            </p>
          )}
          <p className="text-xs text-muted">초대 코드는 선생님이 학급 화면에서 아이 별명마다 만들어 건네줘요. 다른 아이 기록은 볼 수 없어요.</p>
        </KidCard>
      ) : (
        <>
          <KidCard className="flex flex-wrap items-center gap-3">
            <p className="min-w-0 flex-1">
              <b>{link.name}</b> <span className="font-mono text-sm text-muted">{prettyCode(link.code)}</span> · <b>{link.nickname}</b>
            </p>
            <p className="text-sm text-muted">
              낸 날 <b className="text-ink">{list.length}일</b> · 바람 예측 맞힘{" "}
              <b className="text-ink">
                {checks.filter((c) => c.hit).length}/{checks.length}
              </b>
            </p>
            <button type="button" onClick={unlink} className="flex items-center gap-1 rounded-full bg-white px-4 py-1.5 text-sm font-bold shadow-sm">
              <Unlink size={14} aria-hidden="true" /> 연결 끊기
            </button>
          </KidCard>
          <KidCard className="grid gap-2">
            <h2 className="text-lg font-extrabold">아이가 낸 탐구 노트</h2>
            {msg && <p className="text-sm font-bold text-[#d64545]">{msg}</p>}
            {list.length === 0 ? (
              <p className="rounded-2xl border-2 border-dashed border-[#f1e6d8] p-4 text-muted">아직 낸 기록이 없어요. 아이가 탐구 노트에서 &lsquo;우리 반에 내기&rsquo;를 하면 여기에 보여요.</p>
            ) : (
              <ul className="grid gap-2">
                {list.map((e) => {
                  const s = SKY_CHOICES.find((x) => x.key === e.sky);
                  const f = FEEL_CHOICES.find((x) => x.key === e.feel);
                  const p = PREDICT_CHOICES.find((x) => x.key === e.predict_wind);
                  return (
                    <li key={e.date} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-[#f7f9fa] px-3 py-2 text-sm">
                      <b>{shortDate(e.date)}</b>
                      {e.demo && <span className="rounded-full bg-[#fff4e2] px-2 text-xs">데모</span>}
                      <span>{s ? `${s.emoji} ${s.label}` : "하늘 —"}</span>
                      {f && <span>{`${f.emoji} ${f.label}`}</span>}
                      <span className="font-mono">
                        {num(e.values.temp, "℃")} · {num(e.values.wind, " m/s")}
                      </span>
                      {p && <span className="text-muted">내일 바람 예측: {p.label}</span>}
                      {e.note && <span className="min-w-0 flex-1">“{e.note}”</span>}
                    </li>
                  );
                })}
              </ul>
            )}
          </KidCard>
        </>
      )}
    </KidPage>
  );
}
