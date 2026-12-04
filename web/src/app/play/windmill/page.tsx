"use client";

// 놀이: 후~ 불어서 풍차 돌리기 (/play/windmill). 내 입김 풍차와 오늘 제주 바람 풍차를 나란히 놓고 비교합니다.
// 마이크 소리는 이 브라우저 안에서 크기만 재고, 녹음·저장·전송하지 않습니다.
import { Mic, Wind } from "lucide-react";
import { InlineIcon, KidTabs, WhereBar } from "@/components/kid/KidUI";
import { useEffect, useRef, useState } from "react";
import DemoBanner from "@/components/DemoBanner";
import Windmill from "@/components/Windmill";
import CrewBubble from "@/components/CrewBubble";
import { useNow } from "@/hooks/useNow";
import { num } from "@/lib/format";
import { windFriend } from "@/lib/missions";
import { breathLevel, breathName, breathToSpin } from "@/lib/play";
import { logPlay, markDone } from "@/lib/progress";
import { windToSpin } from "@/lib/scene";

type Mic = "off" | "on" | "denied" | "unsupported";

export default function PlayPage() {
  useEffect(() => {
    markDone("play", "windmill"); // 놀이 화면을 열면 도장(이 기기에만)
  }, []);
  const now = useNow();
  const data = now.status === "ready" ? now.data : null;
  const wind = data?.layers.coast?.wind ?? null;

  const [mic, setMic] = useState<Mic>("off");
  const [level, setLevel] = useState(0);
  const [holding, setHolding] = useState(false);
  const [best, setBest] = useState(0);
  const [saved, setSaved] = useState(false);
  const stop = useRef<() => void>(() => {});

  useEffect(() => () => stop.current(), []);

  async function startMic() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setMic("unsupported");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } });
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const buf = new Float32Array(analyser.fftSize);
      let frame = 0;
      const loop = () => {
        analyser.getFloatTimeDomainData(buf);
        let sum = 0;
        for (const v of buf) sum += v * v;
        const l = breathLevel(Math.sqrt(sum / buf.length));
        setLevel(l);
        setBest((b) => Math.max(b, l));
        frame = requestAnimationFrame(loop);
      };
      loop();
      stop.current = () => {
        cancelAnimationFrame(frame);
        stream.getTracks().forEach((t) => t.stop());
        void ctx.close();
      };
      setMic("on");
    } catch {
      setMic("denied");
    }
  }

  function stopMic() {
    stop.current();
    stop.current = () => {};
    setLevel(0);
    setMic("off");
  }

  // 마이크가 없을 때: 단추를 누르고 있는 동안 입김을 부는 것으로 칩니다.
  const shown = mic === "on" ? level : holding ? 0.6 : 0;

  return (
    <main className="mx-auto grid max-w-4xl gap-4 px-4 py-5">
      <WhereBar trail={[{ label: "바람귤 놀이터", href: "/play" }, { label: "풍차 돌리기", icon: Wind }]} />
      <header>
        <h1 className="text-2xl font-extrabold"><InlineIcon icon={Wind} size={26} />후~ 불어서 풍차 돌리기</h1>
        <p className="text-sm text-muted">유아 · 저학년 · 5분 · 선생님이 큰 화면에 띄우고 함께 해요.</p>
      </header>
      <CrewBubble id="sallang" lines={["후~ 하고 불면 풍차가 빙글!", "제주 바람이랑 누가 더 셀까?"]} />
      <DemoBanner data={data} />

      <KidTabs
        label="풍차 돌리기 화면"
        tabs={[
          { id: "mine", emoji: "🌬️", label: "내 입김", panel: (
        <section className="grid gap-2 rounded-card border border-line bg-surface p-4 text-center">
          <h2 className="font-bold">내 입김 풍차</h2>
          <Windmill spin={breathToSpin(shown)} color="var(--color-energy)" label={`내 입김 풍차, 지금 ${breathName(shown)}`} className="h-32 w-full" />
          <div className="h-3 overflow-hidden rounded-pill bg-mist" aria-hidden="true">
            <div className="h-full bg-energy transition-[width] duration-100" style={{ width: `${Math.round(shown * 100)}%` }} />
          </div>
          <p className="text-lg font-bold" aria-live="polite">{breathName(shown)}</p>
          {mic === "on" ? (
            <button type="button" onClick={stopMic} className="justify-self-center rounded-pill border border-line px-4 py-2 text-sm">
              마이크 끄기
            </button>
          ) : (
            <button type="button" onClick={startMic} className="justify-self-center rounded-pill bg-ink px-4 py-2 text-sm text-white">
              <InlineIcon icon={Mic} size={16} color="currentColor" />마이크 켜고 후~ 불기
            </button>
          )}
          <button
            type="button"
            onPointerDown={() => setHolding(true)}
            onPointerUp={() => setHolding(false)}
            onPointerLeave={() => setHolding(false)}
            onKeyDown={(e) => (e.key === " " || e.key === "Enter") && setHolding(true)}
            onKeyUp={() => setHolding(false)}
            className="justify-self-center rounded-pill border border-line px-4 py-2 text-sm select-none"
          >
            마이크 없이: 누르고 있는 동안 후~
          </button>
          {mic === "denied" && <p className="text-xs text-muted">마이크를 쓸 수 없어요. 아래 단추를 눌러서 놀 수 있어요.</p>}
          {mic === "unsupported" && <p className="text-xs text-muted">이 브라우저는 마이크를 지원하지 않아요.</p>}
          {best > 0 && <p className="text-xs text-muted">오늘 가장 센 입김: {breathName(best)}</p>}
          {best > 0 && (
            <button
              type="button"
              onClick={() => {
                logPlay("windmill", `내 입김 ${breathName(best)} · 제주 바람 ${num(wind, " m/s")}`);
                setSaved(true);
              }}
              className="squishy min-h-11 justify-self-center rounded-full bg-[#ff8a3d] px-5 text-sm font-bold text-white"
            >
              {saved ? <span className="pop-yes inline-block">탐구 노트에 적었어요!</span> : "탐구 노트에 적기"}
            </button>
          )}
        </section>
          ) },
          { id: "jeju", emoji: "🌳", label: "제주 바람", panel: (
        <section className="grid gap-2 rounded-card border border-line bg-surface p-4 text-center">
          <h2 className="font-bold">오늘 제주 바람 풍차</h2>
          <Windmill spin={windToSpin(wind)} color="var(--color-sea)" label={`오늘 제주 바람 풍차, 바람 ${num(wind, " m/s")}`} className="h-32 w-full" />
          <p className="text-lg font-bold">{wind != null ? windFriend(wind) : now.status === "loading" ? "불러오는 중..." : "지금은 바람 값을 받지 못했어요"}</p>
          <p className="text-sm text-muted">제주시 바람 {num(wind, " m/s")} · 기상청</p>
          <p className="rounded-xl bg-mist p-3 text-sm">
            🤔 내 입김과 오늘 제주 바람, 어느 풍차가 더 빨리 돌까요? 진짜 풍력발전기는 바람이 약하면(초속 3m쯤보다 약하면) 거의 서 있어요.
          </p>
        </section>
          ) },
          { id: "teacher", emoji: "👩‍🏫", label: "선생님께", panel: (
      <section className="grid gap-1 rounded-card border border-line bg-surface p-4 text-sm">
        <h2 className="font-bold">선생님께</h2>
        <p>① 오늘 제주 풍차를 먼저 보여 주고 &ldquo;바람이 셀까, 약할까?&rdquo; 물어봐요 → ② 아이들이 함께 후~ 불어 내 풍차를 돌려요 → ③ 두 풍차를 비교하고 &ldquo;바람이 일을 해요&rdquo;라고 이름 붙여요.</p>
        <p className="text-xs text-muted">입김 세기는 마이크 소리 크기로 정한 놀이용 값이라 실제 풍속(m/s)이 아니에요. 소리는 녹음·저장·전송하지 않아요.</p>
      </section>
          ) },
        ]}
      />
    </main>
  );
}
