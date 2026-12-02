"use client";

// 오늘 제주 이야기: 같은 실제 값을 나이에 맞는 말로 보여 줍니다.
// 문장은 미리 검토한 눈높이 문장 사전(data/eyelevel.json)에서만 고르고, 숫자만 오늘 값으로 채웁니다.
import { Sparkles, Tag, Volume2 } from "lucide-react";
import { InlineIcon } from "@/components/kid/KidUI";
import { useEffect, useState } from "react";
import { DEMO_ONLY, polishCards } from "@/lib/api";
import { AGES, speakable, stories, type AgeKey, type Story } from "@/lib/eyeLevel";
import type { JejuNow } from "@/lib/now";

const ENGINE: Record<Story["engine"], { label: string; color: string }> = {
  energy: { label: "에너지", color: "var(--color-energy)" },
  space: { label: "우주", color: "var(--color-space)" },
  earth: { label: "지구", color: "var(--color-sea)" },
  bio: { label: "바이오", color: "var(--color-land)" },
};

function canSpeak() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function speak(text: string) {
  if (!canSpeak()) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(speakable(text));
  u.lang = "ko-KR";
  u.rate = 0.9;
  window.speechSynthesis.speak(u);
}

export default function EyeLevelPanel({
  data,
  sunAltitude,
  engine,
  title = "오늘 제주 이야기",
}: {
  data: JejuNow;
  sunAltitude: number | null;
  /** 주면 그 연구소 주제만 보여 줍니다. */
  engine?: Story["engine"];
  title?: string;
}) {
  const [age, setAge] = useState<AgeKey>("g34");
  const [voice, setVoice] = useState(false);
  useEffect(() => {
    // 읽어 주기는 브라우저 기능이라 화면이 뜬 뒤에 확인합니다. 소리는 저장하거나 보내지 않습니다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVoice(canSpeak());
    return () => {
      if (canSpeak()) window.speechSynthesis.cancel();
    };
  }, []);

  const base = stories(data, age, sunAltitude).filter((s) => !engine || s.engine === engine);
  // AI 다듬기: 선생님이 켰을 때만. 서버가 검사한 문장만 바꿔 끼우고, 아니면 사전 문장 그대로.
  const [useAi, setUseAi] = useState(false);
  const [polished, setPolished] = useState<{ key: string; texts: Record<string, string>; mode: "ai" | "rule" } | null>(null);
  const [aiNote, setAiNote] = useState("");
  const polishKey = `${age}|${base.map((s) => `${s.id}:${s.text}`).join("|")}`;
  useEffect(() => {
    if (!useAi || polished?.key === polishKey) return;
    let alive = true;
    polishCards(age, base.map((s) => ({ id: s.id, text: s.text })))
      .then((r) => {
        if (!alive) return;
        setPolished({ key: polishKey, mode: r.mode, texts: Object.fromEntries(r.items.filter((i) => i.polished).map((i) => [i.id, i.text])) });
        setAiNote(r.mode === "ai" ? "" : `AI를 쓸 수 없어서 검토한 문장 그대로 보여 줘요. (${r.reason || "이유 모름"})`);
      })
      .catch((e) => alive && setAiNote(e instanceof Error ? e.message : String(e)));
    return () => {
      alive = false;
    };
    // base 는 polishKey 에 담겨 있어요.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useAi, polishKey]);
  const aiTexts = useAi && polished?.key === polishKey ? polished.texts : {};
  const list = base.map((s) => (aiTexts[s.id] ? { ...s, text: aiTexts[s.id], ai: true } : { ...s, ai: false }));
  const kinder = age === "k";

  return (
    <section className="grid gap-3 rounded-card border border-line bg-surface p-4" aria-labelledby="eyelevel-title">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="eyelevel-title" className="font-bold">{title}</h2>
          <p className="text-sm text-muted">같은 오늘 값을, 누가 읽느냐에 맞춰 바꿔 말해요.</p>
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="누가 읽을까요">
          {AGES.map((a) => (
            <button
              key={a.key}
              type="button"
              onClick={() => setAge(a.key)}
              aria-pressed={age === a.key}
              className={`rounded-pill border px-3 py-1.5 text-sm ${age === a.key ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink"}`}
            >
              {a.emoji} {a.label}
            </button>
          ))}
        </div>
      </div>

      {list.length === 0 ? (
        <p className="text-sm text-muted">지금은 이야기를 만들 데이터를 받지 못했어요.</p>
      ) : (
        <ul className={`grid gap-3 ${kinder ? "sm:grid-cols-2" : "sm:grid-cols-2 xl:grid-cols-3"}`}>
          {list.map((s) => (
            <li key={s.id} className="grid content-start gap-2 rounded-card border border-line p-3" style={{ borderTopColor: ENGINE[s.engine].color, borderTopWidth: 4 }}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold">
                  <span aria-hidden="true">{s.emoji}</span> {s.title}
                </h3>
                {voice && (
                  <button
                    type="button"
                    onClick={() => speak(s.text)}
                    className="rounded-pill border border-line px-2.5 py-1 text-xs"
                    aria-label={`${s.title} 이야기 읽어 주기`}
                  >
                    <InlineIcon icon={Volume2} size={14} color="currentColor" />읽어 주기
                  </button>
                )}
              </div>
              <p className={kinder ? "text-lg leading-relaxed" : "leading-relaxed"}>{s.text}</p>
              {s.ai && <p className="text-xs font-bold text-space">✨ AI가 다듬은 말이에요 · 숫자는 오늘 관측값 그대로</p>}
              {!kinder && (age === "g34" || age === "g5") && (
                <p className="text-sm">
                  <span className="text-muted"><InlineIcon icon={Tag} size={16} />이름 붙이기 · </span>
                  <b>{s.science}</b>
                </p>
              )}
              {!kinder && s.future && (
                <p className="rounded-lg bg-mist px-2.5 py-1.5 text-sm">
                  <span className="font-bold" style={{ color: ENGINE[s.engine].color }}>
                    {ENGINE[s.engine].label} 미래 연결
                  </span>{" "}
                  {s.future}
                </p>
              )}
              <p className="text-xs text-muted">{s.source}</p>
            </li>
          ))}
        </ul>
      )}

      {!DEMO_ONLY && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <label className="flex items-center gap-1.5">
            <input type="checkbox" checked={useAi} onChange={(e) => setUseAi(e.target.checked)} />
            <InlineIcon icon={Sparkles} size={14} color="currentColor" />AI(Gemini)로 말투 다듬기
          </label>
          <span className="text-xs text-muted">사실·숫자는 바꾸지 않고 말투만. 서버가 검사해서 통과한 문장만 바뀌어요.</span>
          {useAi && !aiNote && polished?.key !== polishKey && <span role="status" className="text-xs text-muted">AI가 다듬는 중… (30초쯤 걸릴 수 있어요)</span>}
          {useAi && aiNote && <span role="status" className="text-xs">{aiNote}</span>}
        </div>
      )}
      <p className="text-xs text-muted">
        문장은 미리 검토한 &lsquo;눈높이 문장 사전&rsquo;에서 고르고, 숫자만 오늘의 실제 관측값으로 채웠어요. {useAi ? "AI가 다듬은 카드는 따로 표시했어요." : "AI가 지어낸 문장이 아니에요."}
        {voice && " 읽어 주기는 이 컴퓨터의 브라우저 음성을 써요(소리는 저장하지 않아요)."}
      </p>
    </section>
  );
}
