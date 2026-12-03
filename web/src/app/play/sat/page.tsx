"use client";

// 놀이: 우주에서 본 오늘의 제주 (/play/sat). 내가 본 하늘(관측) → 천리안 2A 위성 사진 · 기상청 하늘 상태와 나란히 비교.
// 맞고 틀림은 없어요(관측만). 위성 사진이 없으면(키 없음 · 데모 · 실패) 이유만 보여 주고 사진을 지어내지 않아요.
import { Cloud, CloudSun, Cloudy, Sun } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import DemoBanner from "@/components/DemoBanner";
import Mascot from "@/components/Mascot";
import { useNow } from "@/hooks/useNow";
import { fetchSatellite } from "@/lib/api";

const MINE = [
  { k: "맑음", icon: Sun, text: "파란 하늘이 넓어요" },
  { k: "구름 조금", icon: CloudSun, text: "구름이 군데군데" },
  { k: "구름 많음", icon: Cloudy, text: "구름이 절반 넘게" },
  { k: "흐림", icon: Cloud, text: "하늘이 거의 다 구름" },
];

type Sat = { status: "loading" } | { status: "ready"; url: string; observedAt: string | null; channel: string | null } | { status: "none"; why: string };

export default function SatPlayPage() {
  const now = useNow();
  const data = now.status === "ready" ? now.data : null;
  const coast = data?.layers.coast ?? null;
  const [mine, setMine] = useState<string | null>(null);
  const [sat, setSat] = useState<Sat>({ status: "loading" });

  useEffect(() => {
    const c = new AbortController();
    let url = "";
    fetchSatellite(c.signal)
      .then((s) => {
        url = s.url;
        setSat({ status: "ready", ...s });
      })
      .catch((e: Error) => !c.signal.aborted && setSat({ status: "none", why: e.message }));
    return () => {
      c.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, []);

  const time = (iso: string | null) => (iso ? new Date(iso).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Seoul" }) : "—");

  return (
    <main className="mx-auto grid max-w-3xl gap-4 px-4 py-5">
      <header className="flex items-center gap-3">
        <img src="/cards/diary-sky.svg" alt="" className="hidden w-32 rounded-2xl sm:block" />
        <div>
          <h1 className="text-2xl font-bold">우주에서 본 오늘의 제주</h1>
          <p className="text-sm text-muted">1 ~ 5학년 · 5분 · 땅에서 본 하늘과 우주(36,000km)에서 본 구름을 나란히 놓아 봐요.</p>
        </div>
      </header>
      <DemoBanner data={data} />

      <section className="grid gap-3 rounded-card border border-line bg-surface p-4">
        <div className="flex items-center gap-2">
          <Mascot size={52} mood={mine ? "wow" : "think"} />
          <p className="flex-1 rounded-2xl border-2 border-ink/80 bg-white px-3 py-2 font-bold leading-snug">
            {mine ? `내 관측: ${mine}. 이제 우주에서 본 모습을 볼까?` : "1. 창밖 하늘을 보고 골라요!"}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {MINE.map((m) => (
            <button key={m.k} type="button" onClick={() => setMine(m.k)} className={`grid min-h-20 place-items-center rounded-xl border-2 p-2 ${mine === m.k ? "border-space bg-space/10" : "border-ink/60 bg-white"}`}>
              <m.icon size={28} aria-hidden="true" className="text-space" />
              <b>{m.k}</b>
              <span className="text-xs text-muted">{m.text}</span>
            </button>
          ))}
        </div>
      </section>

      {mine && (
        <section className="grid gap-3 rounded-card border border-line bg-surface p-4">
          <h2 className="font-bold">2. 같은 하늘, 세 가지 눈</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            <p className="rounded-xl bg-mist px-3 py-2">
              <span className="text-sm text-muted">내 눈(땅)</span>
              <br />
              <b className="text-lg">{mine}</b>
            </p>
            <p className="rounded-xl bg-mist px-3 py-2">
              <span className="text-sm text-muted">기상청 하늘 상태(제주 해안)</span>
              <br />
              <b className="text-lg">{coast?.sky_label ?? "—"}</b>
              {!coast?.sky_label && <span className="block text-xs text-muted">자료를 받지 못했어요.</span>}
            </p>
          </div>
          <figure className="grid gap-1">
            <figcaption className="text-sm text-muted">천리안 2A호 위성 눈(우주)</figcaption>
            {sat.status === "loading" && <p className="text-sm text-muted">위성 사진을 받고 있어요…</p>}
            {sat.status === "none" && (
              <div className="flex items-center gap-3 rounded-xl border border-dashed border-line p-3">
                <img src="/cards/no-data.svg" alt="" className="w-20 rounded-xl" />
                <p className="text-sm">
                  오늘은 위성 사진을 보여 줄 수 없어요. ({sat.why}) 사진 없이도 내 관측과 기상청 하늘 상태를 비교해 봐요.
                </p>
              </div>
            )}
            {sat.status === "ready" && (
              <>
                <img src={sat.url} alt="천리안 2A호가 본 한반도 주변 구름 사진" className="w-full rounded-xl bg-black" />
                <p className="text-sm">
                  한반도 아래쪽 바다에 있는 작은 섬, 제주를 찾아봐요. {sat.channel === "IR105" ? "밤이라 열(적외선)로 찍은 사진이에요. 하얄수록 차갑고 높은 구름이에요." : "햇빛으로 찍은 사진이에요. 하얀 것이 구름이에요."}
                </p>
              </>
            )}
          </figure>
          <p className="rounded-xl bg-mist px-3 py-2 text-sm">
            셋이 같나요, 다른가요? 땅에서는 머리 위 하늘만, 위성은 넓은 땅 위를 한꺼번에 봐요. 정답은 없어요. 다르면 왜 다를지 친구와 이야기해 봐요. <b>미래 연결 ·</b> 제주에서도 작은 위성을 만들어 우주에서 지구를 지켜봐요.
          </p>
          <p className="text-xs text-muted">
            출처: 기상청 천리안위성 2A호(GK2A){sat.status === "ready" ? ` · 관측 ${time(sat.observedAt)}` : ""} · 기상청 초단기예보({coast?.observed_at ?? "—"}){data?.demo ? " · 데모(지난 실제 값)" : ""}
          </p>
          <Link href="/play" className="justify-self-start rounded-pill border border-line px-4 py-2 text-sm font-bold">
            놀이 목록으로
          </Link>
        </section>
      )}
    </main>
  );
}
