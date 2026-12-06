"use client";

// 오늘 제주 이야기: 같은 실제 값을 나이에 맞는 말로 보여 줍니다.
// 문장은 미리 검토한 눈높이 문장 사전(data/eyelevel.json)에서만 고르고, 숫자만 오늘 값으로 채웁니다.
import { ChevronRight, Sparkles, Tag, Volume2, X } from "lucide-react";
import { InlineIcon } from "@/components/kid/KidUI";
import { useEffect, useState } from "react";
import { DEMO_ONLY, polishCards } from "@/lib/api";
import { AGES, factsFrom, speakable, stories, TOPICS, type Facts, type Story } from "@/lib/eyeLevel";
import type { JejuNow } from "@/lib/now";

const ENGINE: Record<Story["engine"], { label: string; color: string }> = {
  energy: { label: "에너지", color: "var(--color-energy)" },
  space: { label: "우주", color: "var(--color-space)" },
  earth: { label: "지구", color: "var(--color-sea)" },
  bio: { label: "바이오", color: "var(--color-land)" },
};

// 주제마다 그림(직접 그린 그림 CC0)과 한눈에 보이는 핵심 값. 값이 없으면 "—".

const IMG: Record<string, string> = {
  wind: "/missions/e01-wind-friend.svg",
  windDirection: "/missions/e04-wind-direction.svg",
  windForecast: "/missions/e05-next-hour-wind.svg",
  sky: "/missions/e08-cloud-solar.svg",
  rain: "/missions/e04-wind-direction.svg",
  temp: "/missions/b01-sun-hat.svg",
  sun: "/missions/b02-plant-shield.svg",
  daylight: "/missions/e07-daylight-hours.svg",
  solarPower: "/missions/e08-cloud-solar.svg",
  mountain: "/missions/l01-hallasan-colder.svg",
  tide: "/missions/l02-tide-in-out.svg",
  seaTemp: "/jeju/haenyeo-tide.svg",
  moon: "/missions/s04-moon-shape.svg",
  iss: "/missions/s02-iss-where.svg",
};

function keyValue(topic: string, f: Facts, data: JejuNow): string {
  const v = f.fill;
  switch (topic) {
    case "wind":
      return v.wind ? `${v.wind} m/s` : "—";
    case "windDirection":
      return v.windDirName ?? "—";
    case "windForecast":
      return v.windForecast ? `${v.windForecast} m/s` : "—";
    case "sky":
      return data.layers.coast?.sky_label ?? "—";
    case "rain":
      return v.ptyLabel || "—";
    case "temp":
      return v.temp ? `${v.temp}℃` : "—";
    case "sun":
      return v.sunAlt ? `${v.sunAlt}°` : "—";
    case "daylight":
      return v.dayHours ? `${v.dayHours}시간` : "—";
    case "solarPower":
      return v.solarPower ? `${v.solarPower} MJ/㎡` : "—";
    case "mountain":
      return v.hallasanTemp ? `${v.hallasanTemp}℃` : "—";
    case "tide":
      return v.tide ? `${v.tide} cm` : "—";
    case "seaTemp":
      return v.waterTemp ? `${v.waterTemp}℃` : "—";
    case "moon":
      return v.moonShape ?? "—";
    case "iss":
      return v.issKm ?? "—";
    default:
      return "—";
  }
}

function StoryImage({ topic, wide = false }: { topic: string; wide?: boolean }) {
  const src = IMG[topic];
  if (src) return <img src={src} alt="" width={320} height={200} className={`${wide ? "aspect-[2/1]" : "aspect-[8/5]"} w-full object-cover`} />;
  return (
    <div className={`grid ${wide ? "aspect-[2/1]" : "aspect-[8/5]"} w-full place-items-center border-b border-dashed border-[#d7cbbd] bg-[#f4efe7] text-xs font-bold text-muted`} aria-label="그림 추가 예정">
      그림 추가 예정
    </div>
  );
}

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
  // 이야기 탭은 모든 연령이 함께 보므로 저학년 문장을 공통으로 사용합니다.
  // 다른 메뉴의 연령 선택이나 기기 저장 상태와 연결하지 않습니다.
  const age = (() => "g12" as "k" | "g12")();
  const [voice, setVoice] = useState(false);
  useEffect(() => {
    // 읽어 주기는 브라우저 기능이라 화면이 뜬 뒤에 확인합니다. 소리는 저장하거나 보내지 않습니다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVoice(canSpeak());
    return () => {
      if (canSpeak()) window.speechSynthesis.cancel();
    };
  }, []);

  const base = stories(data, age, sunAltitude).map((s) => ({ ...s, id: s.id })).filter((s) => !engine || s.engine === engine);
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
  const plannedMissing = engine === "energy"
    ? ["windDirection", "windForecast", "solarPower"].filter((topic) => !list.some((story) => story.topic === topic))
    : [];
  const kinder = age === "k";
  const facts = factsFrom(data, sunAltitude);
  const [open, setOpen] = useState<string | null>(null);
  const openAt = list.findIndex((x) => x.id === open);
  const shown = openAt >= 0 ? list[openAt] : null;
  const next = openAt >= 0 && list.length > 1 ? list[(openAt + 1) % list.length] : null;

  return (
    <section className="grid gap-3 rounded-[28px] bg-white p-5 shadow-[0_6px_0_rgba(232,98,26,0.08)]" aria-labelledby="eyelevel-title">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="eyelevel-title" className="text-lg font-bold">{title}</h2>
          <p className="text-sm font-light text-muted">궁금한 주제를 눌러 보세요.</p>
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="누가 읽을까요">
          {([] as typeof AGES).map((a) => (
            <button
              key={a.key}
              type="button"
              onClick={() => undefined}
              aria-pressed={age === a.key}
              className={`min-h-11 rounded-full px-3.5 text-sm font-bold ${age === a.key ? "bg-[#5a2e14] text-white" : "bg-[#f7f2ea] text-ink"}`}
            >
              {a.label}
            </button>
          ))}
        </div>
      </div>

      {list.length === 0 && plannedMissing.length === 0 ? (
        <p className="text-sm text-muted">지금은 이야기를 만들 데이터를 받지 못했어요.</p>
      ) : (
        // 카탈로그: 그림 + 주제명 + 핵심 값 + 읽어 주기. 누르면 상세(이야기 · 이름 붙이기 · 미래 연결 · 출처)로
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {list.map((s) => (
            <li key={s.id} className="relative">
              <button type="button" onClick={() => setOpen(s.id)} className="grid w-full overflow-hidden rounded-[22px] bg-[#fff8ee] text-left transition hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(232,98,26,0.15)]">
                <StoryImage topic={s.topic} />
                <span className="grid gap-1 p-3 pr-12">
                  <span className="text-sm font-medium text-muted">{s.title}</span>
                  <b className="text-xl leading-tight" style={{ color: ENGINE[s.engine].color }}>
                    {keyValue(s.topic, facts, data)}
                  </b>
                </span>
              </button>
              {voice && (
                <button type="button" onClick={() => speak(s.text)} aria-label={`${s.title} 읽어 주기`} className="absolute bottom-3 right-3 grid h-10 w-10 place-items-center rounded-full bg-white text-[#e8621a] shadow-sm">
                  <Volume2 size={18} aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
          {plannedMissing.map((topic) => (
            <li key={topic} className="overflow-hidden rounded-[22px] bg-[#fff8ee]">
              <StoryImage topic={topic} />
              <span className="grid gap-1 p-3">
                <span className="text-sm font-medium text-muted">{TOPICS[topic].title}</span>
                <b className="text-xl text-muted">—</b>
                <span className="text-xs text-muted">API 데이터를 기다리고 있어요.</span>
              </span>
            </li>
          ))}
        </ul>
      )}

      {shown && (
        <div role="dialog" aria-modal="true" aria-label={`${shown.title} 자세히`} className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={() => setOpen(null)}>
          <div className="grid max-h-[90vh] w-full max-w-lg overflow-auto rounded-[28px] bg-white" onClick={(e) => e.stopPropagation()}>
            <StoryImage topic={shown.topic} wide />
            <div className="grid gap-3 p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="grid gap-1">
                  <span className="w-fit rounded-full px-2.5 py-0.5 text-xs font-bold text-white" style={{ background: ENGINE[shown.engine].color }}>
                    {ENGINE[shown.engine].label}
                  </span>
                  <h3 className="text-2xl font-bold">{shown.title}</h3>
                </div>
                <button type="button" onClick={() => setOpen(null)} aria-label="닫기" className="grid h-11 w-11 place-items-center rounded-full bg-[#f7f2ea]">
                  <X size={20} aria-hidden="true" />
                </button>
              </div>
              <p className="w-fit rounded-xl bg-[#fff3e6] px-3 py-1 text-3xl font-bold" style={{ color: ENGINE[shown.engine].color }}>
                {keyValue(shown.topic, facts, data)}
              </p>
              <p className={kinder ? "text-xl leading-relaxed" : "text-lg font-light leading-relaxed"}>{shown.text}</p>
              {voice && (
                <button type="button" onClick={() => speak(shown.text)} className="flex min-h-11 w-fit items-center gap-1.5 rounded-full bg-[#ff8a3d] px-4 text-sm font-bold text-white">
                  <Volume2 size={16} aria-hidden="true" /> 읽어 주기
                </button>
              )}
              {shown.ai && <p className="text-xs font-bold text-space">AI가 다듬은 말이에요 · 숫자는 오늘 관측값 그대로</p>}
              {!kinder && (
                <p className="text-sm">
                  <span className="text-muted">
                    <InlineIcon icon={Tag} size={16} />
                    이름 붙이기 ·{" "}
                  </span>
                  <b className="rounded bg-[#fff3e6] px-1.5">{shown.science}</b>
                </p>
              )}
              {!kinder && shown.future && (
                <p className="rounded-xl bg-[#f7f2ea] px-3 py-2 text-sm">
                  <b style={{ color: ENGINE[shown.engine].color }}>{ENGINE[shown.engine].label} 미래 연결 </b>
                  {shown.future}
                </p>
              )}
              <p className="text-xs text-muted">출처 · {shown.source}</p>
              {next && (
                <button type="button" onClick={() => setOpen(next.id)} className="flex min-h-11 items-center justify-end gap-1 text-sm font-bold text-[#e8621a]">
                  다음 주제 · {next.title} <ChevronRight size={16} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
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
