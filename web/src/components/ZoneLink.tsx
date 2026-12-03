// 3D 제주에서 누른 곳(바다 · 땅 · 한라산 꼭대기) 안내 + 에너지 · 우주 · 바이오로 잇는 작은 판.
// 지도(/map)와 앱 웹뷰(/embed/jeju3d)가 같이 써요. 말풍선은 2줄, 얼굴은 5인방 얼굴 그림.
import Link from "next/link";
import { CREW, FACE_IMG, faceImg } from "@/data/crew";
import { ENGINES, ZONES, type Engine, type Zone } from "@/lib/zones";

export default function ZoneLink({ zone, engine, onEngine, links = true, compact = false }: { zone: Zone | null; engine: Engine | null; onEngine: (e: Engine) => void; links?: boolean; compact?: boolean }) {
  const z = zone ? ZONES[zone] : null;
  const crew = CREW[engine ? ENGINES[engine].crew : (z?.crew ?? "gyul")];
  const [a, b] = engine ? ([`${ENGINES[engine].label} 쪽으로 날아왔어!`, ENGINES[engine].hint] as const) : (z?.lines ?? ["바다 · 땅 · 한라산 꼭대기를 눌러 봐!", "에너지 · 우주 · 바이오로도 갈 수 있어."]);
  return (
    <div className={`grid gap-2 rounded-[22px] bg-white/95 shadow-sm backdrop-blur ${compact ? "p-2" : "p-3"}`}>
      <div className="flex items-center gap-2">
        <span className="h-11 w-11 shrink-0 overflow-hidden rounded-full p-0.5" style={{ background: `${crew.color}22` }}>
          <img src={faceImg(crew.id)} alt={crew.name} className={FACE_IMG} />
        </span>
        <p className="grid min-w-0 leading-snug" role="status">
          <b className="text-xs" style={{ color: crew.color }}>
            {crew.name}
            {z && ` · ${z.label}`}
          </b>
          <span className="truncate text-sm font-medium">{a}</span>
          <span className="truncate text-sm font-light">{b}</span>
        </p>
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="3대 성장엔진으로 가기">
        {(z?.engines ?? (["energy", "space", "bio"] as Engine[])).map((e) => {
          const info = ENGINES[e];
          const on = engine === e;
          return (
            <span key={e} className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onEngine(e)}
                aria-pressed={on}
                className={`min-h-10 rounded-full px-3.5 text-sm font-bold shadow-sm transition ${on ? "text-white" : "bg-white hover:-translate-y-0.5"}`}
                style={on ? { background: CREW[info.crew].color } : { color: CREW[info.crew].color }}
              >
                {info.label}
              </button>
              {links && on && (
                <Link href={`/labs/${info.lab}`} className="text-xs font-bold underline-offset-2 hover:underline" style={{ color: CREW[info.crew].color }}>
                  연구소 →
                </Link>
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}
