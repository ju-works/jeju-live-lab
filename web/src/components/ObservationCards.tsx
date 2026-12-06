"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchSatellite } from "@/lib/api";
import { num, observedLabel, tideTrendLabel } from "@/lib/format";
import type { JejuNow } from "@/lib/now";

type Row = { label: string; value: string };
function Card({ icon, title, tone, rows, source, at, href, hrefLabel }: { icon: string; title: string; tone: string; rows: Row[]; source?: string; at?: string; href: string; hrefLabel: string }) {
  return <article className="flex min-h-[250px] flex-col rounded-card border border-line bg-white p-4" style={{ borderTop: `4px solid ${tone}` }}><div className="flex items-center gap-2"><span className="text-2xl" aria-hidden="true">{icon}</span><h3 className="font-bold">{title}</h3></div><dl className="mt-4 grid gap-2 text-sm">{rows.map((r) => <div key={r.label} className="flex items-baseline justify-between gap-3"><dt className="text-muted">{r.label}</dt><dd className="text-right font-mono text-lg font-bold">{r.value}</dd></div>)}</dl><p className="mt-auto pt-4 text-xs text-muted">{source ?? "자료 없음"}{at ? ` · ${at}` : ""}</p><Link href={href} className="mt-3 flex items-center justify-between rounded-xl border border-line bg-white px-3 py-2 text-sm font-bold hover:bg-mist"><span>{hrefLabel}</span><span aria-hidden="true">→</span></Link></article>;
}
export default function ObservationCards({ data }: { data: JejuNow }) {
  const { coast, hallasan, sea, sky, space } = data.layers;
  const solar = data.observations?.jeju_solar;
  const uv = data.observations?.gosan_uv;
  const [sat, setSat] = useState<{ at: string | null; channel: string | null } | null>(null);
  useEffect(() => { const c = new AbortController(); fetchSatellite(c.signal).then((v) => setSat({ at: v.observedAt, channel: v.channel })).catch(() => setSat(null)); return () => c.abort(); }, []);
  const date = sat?.at ? new Date(sat.at) : null;
  const satDate = date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" }).replaceAll("-", ".") : "자료 없음";
  const satTime = date && !Number.isNaN(date.getTime()) ? date.toLocaleTimeString("ko-KR", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", hour12: false }) : "—";
  const iss = space?.iss;
  return <section className="grid gap-3" aria-labelledby="now-observation-title"><header><h2 id="now-observation-title" className="text-2xl font-bold">바다에서 우주까지, 제주의 관측값</h2><p className="mt-1 text-sm text-muted">제주의 자연을 관측하고 더 깊이 탐구해 보세요.</p></header><div className="grid grid-cols-1 gap-3 md:grid-cols-2">
    <Card icon="🌬️" title="바람" tone="var(--color-energy)" rows={[{ label: "풍속", value: num(coast?.wind, " m/s") }, { label: "풍향", value: coast?.wind_dir != null ? `${coast.wind_dir}°` : "자료 없음" }, { label: "앞으로의 바람", value: "자료 없음" }]} source={coast?.source} at={observedLabel(coast?.observed_at)} href="/labs/energy" hrefLabel="에너지 연구소 탐구하기" />
    <Card icon="🌡️" title="높이별 기온" tone="var(--color-land)" rows={[{ label: "제주시", value: num(coast?.temp, "℃") }, { label: "한라산", value: num(hallasan?.temp, "℃") }, { label: "고도", value: "1,947m" }]} source={hallasan?.source ?? coast?.source} at={observedLabel(hallasan?.observed_at ?? coast?.observed_at)} href="/jeju/korean-fir" hrefLabel="한라산 살펴보기" />
    <Card icon="🌊" title="바다 수온" tone="var(--color-sea)" rows={[{ label: "관측 지점", value: sea?.station ?? "자료 없음" }, { label: "바닷물 온도", value: num(sea?.water_temp, "℃") }]} source={sea?.source} at={observedLabel(sea?.water_temp_observed_at ?? sea?.tide_observed_at)} href="/labs/earth" hrefLabel="바다·한라산 연구소 탐구하기" />
    <Card icon="⚡" title="에너지" tone="var(--color-energy)" rows={[{ label: "일사량", value: num(solar?.mj_m2, " MJ/㎡") }, { label: "자외선", value: num(uv?.index, "") }, { label: "하늘 상태", value: coast?.sky_label ?? "자료 없음" }]} source={solar?.source ?? uv?.source ?? coast?.source} at={observedLabel(solar?.observed_at ?? uv?.observed_at ?? coast?.observed_at)} href="/labs/energy" hrefLabel="에너지 연구소 탐구하기" />
    <Card icon="💧" title="물" tone="var(--color-sea)" rows={[{ label: "조위", value: num(sea?.tide_cm, " cm", 0) }, { label: "상태", value: tideTrendLabel(sea?.tide_trend) }]} source={sea?.source} at={observedLabel(sea?.tide_observed_at)} href="/labs/earth" hrefLabel="바다·한라산 연구소 탐구하기" />
    <Card icon="☀️🌙" title="하늘 · 해와 달" tone="var(--color-space)" rows={[{ label: "일출 · 일몰", value: `${sky?.sunrise ?? "—"} · ${sky?.sunset ?? "—"}` }, { label: "월출 · 월몰", value: `${sky?.moonrise ?? "—"} · ${sky?.moonset ?? "—"}` }, { label: "달 나이", value: num(sky?.moon_age, "일") }]} source={sky?.source} at={observedLabel(data.updated_at)} href="/play/stars" hrefLabel="하늘 지도 살펴보기" />
    <Card icon="🛰️" title="우주 · 우주 집(ISS)" tone="var(--color-space)" rows={iss ? [{ label: "고도", value: `${Math.round(iss.altitude_km)} km` }, { label: "속도", value: `${Math.round(iss.velocity_kmh).toLocaleString()} km/h` }] : [{ label: "상태", value: "자료 없음" }]} source={space?.source} at={observedLabel(iss?.observed_at)} href="/play/iss" hrefLabel="우주 집 잡기" />
    <Card icon="📡" title="천리안 2A호 · 위성 관측" tone="var(--color-space)" rows={[{ label: "고도 약", value: "36,000 km" }, { label: "관측 날짜", value: satDate }, { label: "관측 시각 · 채널", value: `${satTime} · ${sat?.channel ?? "자료 없음"}` }, { label: "수신 상태", value: sat ? "수신 완료" : "자료 없음" }]} source="천리안 2A호" href="/play/satellite" hrefLabel="실제 위성영상 탐구하기" />
  </div></section>;
}
