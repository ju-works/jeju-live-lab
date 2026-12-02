"""탐구 미션 카드 그림 20장을 코드로 그립니다(SVG). 개발할 때 한 번만 실행합니다.

실행(api 폴더):  .venv/Scripts/python tools/make_mission_art.py
결과: web/public/missions/*.svg  (320×200, 파일 이름은 web/src/data/missions.ts 와 같음)

그림체 (2026-12-02 바꿈): 마스코트 바람귤과 같은 말랑한 손그림체 — 가는 갈색 테두리, 파스텔 단색, 점 눈.
바람귤 그림은 앱의 app/assets/images/mascot_*.svg (웹 components/Mascot.tsx 와 같은 그림)를 그대로 불러와 씁니다.
이 그림들은 이 저장소에서 처음부터 만든 것이라 다른 사람의 저작권이 없고, CC0(누구나 자유롭게 사용)로 둡니다.
"""

import math
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "web" / "public" / "missions"
MASCOT_DIR = ROOT / "app" / "assets" / "images"

LINE = "#3b2b24"
W = 'stroke="#3b2b24" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"'
W2 = 'stroke="#3b2b24" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"'

# 연구소별 바탕(파스텔 단색) · 땅 색
THEME = {
    "energy": ("#fff1e3", "#ffe0c4"),
    "space": ("#e8ebff", "#d6dcff"),
    "night": ("#2e3a6e", "#3d4a85"),
    "earth": ("#e3f3f5", "#cbe8ec"),
    "bio": ("#e8f6e3", "#d2ecc8"),
}


def mascot_inner(mood: str) -> str:
    """바람귤 SVG 의 속 내용(바깥 <svg> 를 뗀 것)."""
    text = (MASCOT_DIR / f"mascot_{mood}.svg").read_text(encoding="utf-8")
    return re.sub(r"^.*?<svg[^>]*>|</svg>\s*$", "", text, flags=re.S)


def mascot(x: float, y: float, size: float, mood: str = "hi", flip: bool = False) -> str:
    """(x, y) = 바람귤 그림 왼쪽 위, size = 너비(px). 원본은 200×200."""
    s = size / 200
    t = f"translate({x + (size if flip else 0):.1f} {y:.1f}) scale({-s if flip else s:.3f} {s:.3f})"
    return f'<g transform="{t}">{mascot_inner(mood)}</g>'


# ── 배경(일러스트 장면) ──────────────────────────
# 낮: 물드는 하늘 · 몽글 구름 · 겹친 언덕 · 풀 포기 · 꽃 · 나비 / 밤: 은하수 번짐 · 반짝 별 · 별자리 · 반딧불이 / 바다: 물빛 · 물결 반짝임 · 모래

import random

PALETTE = {
    # 하늘 위 · 아래, 먼 언덕, 가까운 언덕, 땅, 꽃 색
    "energy": ("#ffe3c2", "#fff6e6", "#cfe6b8", "#b6dc9c", "#a5d38a", ["#ffb3b3", "#fff0a8", "#ffffff"]),
    "bio": ("#d9f0ff", "#f4fbff", "#cbe8b5", "#aedd94", "#98d27c", ["#ffb3c7", "#fff0a8", "#ffffff", "#c9b5ff"]),
    "earth": ("#cfeeff", "#f2fbff", "#c4e6c4", "#a9dca6", "#94d28f", ["#ffffff", "#fff0a8"]),
    "space": ("#d9dcff", "#fff0f3", "#c9d4f0", "#b6c8ea", "#a7bfe6", ["#ffffff", "#ffe8a8"]),
}


def defs(uid: str, theme: str) -> str:
    sky_top, sky_bottom = PALETTE.get(theme, PALETTE["energy"])[:2]
    return (
        f'<defs><linearGradient id="{uid}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{sky_top}"/><stop offset="1" stop-color="{sky_bottom}"/></linearGradient>'
        f'<linearGradient id="{uid}night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f2a5c"/><stop offset="0.6" stop-color="#3b3f86"/><stop offset="1" stop-color="#6a5aa8"/></linearGradient>'
        f'<linearGradient id="{uid}sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fd3e6"/><stop offset="1" stop-color="#3fa7c9"/></linearGradient>'
        f'<radialGradient id="{uid}glow"><stop offset="0" stop-color="#fff7c2" stop-opacity="0.95"/><stop offset="1" stop-color="#fff7c2" stop-opacity="0"/></radialGradient>'
        f'<radialGradient id="{uid}neb1"><stop offset="0" stop-color="#b9a4ff" stop-opacity="0.75"/><stop offset="1" stop-color="#b9a4ff" stop-opacity="0"/></radialGradient>'
        f'<radialGradient id="{uid}neb2"><stop offset="0" stop-color="#8fe0e8" stop-opacity="0.55"/><stop offset="1" stop-color="#8fe0e8" stop-opacity="0"/></radialGradient>'
        f'<filter id="{uid}soft"><feGaussianBlur stdDeviation="1.2"/></filter>'
        f'<clipPath id="{uid}card"><rect width="320" height="200" rx="18"/></clipPath></defs>'
    )


def fluffy(cx, cy, s=1.0, fill="#ffffff", shade="#e8eefc"):
    """몽글몽글 구름: 테두리 + 아래쪽 그늘."""
    d = (f"M{cx-40*s:.1f} {cy+8*s:.1f} q{-14*s:.1f} {-2*s:.1f} {-10*s:.1f} {-15*s:.1f} q{6*s:.1f} {-12*s:.1f} {20*s:.1f} {-8*s:.1f} "
         f"q{4*s:.1f} {-18*s:.1f} {24*s:.1f} {-16*s:.1f} q{10*s:.1f} {-14*s:.1f} {28*s:.1f} {-4*s:.1f} q{18*s:.1f} {-4*s:.1f} {22*s:.1f} {12*s:.1f} "
         f"q{14*s:.1f} {2*s:.1f} {12*s:.1f} {14*s:.1f} q{-2*s:.1f} {9*s:.1f} {-14*s:.1f} {9*s:.1f} Z")
    return (f'<path d="{d}" fill="{fill}" stroke="#3b2b24" stroke-width="1.6" stroke-linejoin="round" opacity="0.95"/>'
            f'<path d="M{cx-36*s:.1f} {cy+6*s:.1f} q{36*s:.1f} {-8*s:.1f} {76*s:.1f} {0:.1f}" fill="none" stroke="{shade}" stroke-width="{5*s:.1f}" stroke-linecap="round"/>')


def tufts(rng, y0, n, color="#6fb35a"):
    out = ""
    for _ in range(n):
        x = rng.uniform(8, 312)
        y = y0 + rng.uniform(0, 26)
        out += f'<path d="M{x:.1f} {y:.1f} q-2 -7 -5 -9 M{x:.1f} {y:.1f} q0 -8 1 -11 M{x:.1f} {y:.1f} q3 -6 6 -8" fill="none" stroke="{color}" stroke-width="1.6" stroke-linecap="round"/>'
    return out


def flowers(rng, y0, n, colors):
    out = ""
    for _ in range(n):
        x, y = rng.uniform(10, 310), y0 + rng.uniform(0, 24)
        c = rng.choice(colors)
        petals = "".join(f'<circle cx="{x + 2.6*math.cos(a):.1f}" cy="{y + 2.6*math.sin(a):.1f}" r="2.2" fill="{c}" stroke="#3b2b24" stroke-width="0.6"/>' for a in [k * 2 * math.pi / 5 for k in range(5)])
        out += petals + f'<circle cx="{x:.1f}" cy="{y:.1f}" r="1.4" fill="#ffcf5a"/>'
    return out


def butterfly(x, y, c="#ffd1e6"):
    return (f'<path d="M{x} {y} q-8 -8 -10 0 q2 6 10 0 q8 -8 10 0 q-2 6 -10 0" fill="{c}" stroke="#3b2b24" stroke-width="1"/>'
            f'<path d="M{x} {y-2} l-2 -5 M{x} {y-2} l2 -5" stroke="#3b2b24" stroke-width="0.8" stroke-linecap="round"/>')


def scene_day(uid, theme, rng):
    sky_top, sky_bottom, far, mid, near, fl = PALETTE[theme]
    return (
        f'<rect width="320" height="200" fill="url(#{uid}sky)"/>'
        + fluffy(70, 34, 0.7) + fluffy(258, 26, 0.55) + fluffy(176, 52, 0.4)
        + f'<path d="M0 132 Q 50 100 110 118 T 220 112 T 320 120 V200 H0 Z" fill="{far}" stroke="#3b2b24" stroke-width="1.2" stroke-opacity="0.35"/>'
        + f'<path d="M0 150 Q 70 128 150 146 T 320 140 V200 H0 Z" fill="{mid}" stroke="#3b2b24" stroke-width="1.4" stroke-opacity="0.45"/>'
        + f'<path d="M0 168 Q 90 152 170 166 T 320 160 V200 H0 Z" fill="{near}" stroke="#3b2b24" stroke-width="1.6" stroke-opacity="0.55"/>'
        + tufts(rng, 160, 26) + flowers(rng, 166, 14, fl)
        + butterfly(rng.uniform(150, 300), rng.uniform(70, 110))
    )


def scene_night(uid, rng):
    stars = ""
    for _ in range(60):
        x, y, r = rng.uniform(0, 320), rng.uniform(0, 140), rng.uniform(0.5, 1.6)
        stars += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="#ffffff" opacity="{rng.uniform(0.5, 1):.2f}"/>'
    twinkles = "".join(sparkle(rng.uniform(10, 310), rng.uniform(8, 120), rng.uniform(3, 5), "#fff6c9") for _ in range(7))
    cons = [(rng.uniform(170, 310), rng.uniform(12, 70)) for _ in range(5)]
    cons.sort()
    con = ('<polyline points="' + " ".join(f"{x:.1f},{y:.1f}" for x, y in cons) + '" fill="none" stroke="#c9d2ff" stroke-width="1" stroke-dasharray="2 4" opacity="0.8"/>'
           + "".join(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="2" fill="#fff6c9"/>' for x, y in cons))
    fireflies = "".join(f'<circle cx="{rng.uniform(10, 310):.1f}" cy="{rng.uniform(150, 185):.1f}" r="3" fill="url(#{uid}glow)"/>' for _ in range(8))
    return (
        f'<rect width="320" height="200" fill="url(#{uid}night)"/>'
        f'<ellipse cx="190" cy="60" rx="150" ry="38" fill="url(#{uid}neb1)" transform="rotate(-18 190 60)"/>'
        f'<ellipse cx="120" cy="90" rx="110" ry="26" fill="url(#{uid}neb2)" transform="rotate(-14 120 90)"/>'
        + stars + twinkles + con
        + '<path d="M0 150 Q 60 130 130 146 T 320 138 V200 H0 Z" fill="#2c3a6e" stroke="#151c3a" stroke-width="1.4"/>'
        + '<path d="M0 170 Q 90 156 170 168 T 320 162 V200 H0 Z" fill="#3a4b84" stroke="#151c3a" stroke-width="1.4"/>'
        + tufts(rng, 162, 18, "#5b6fa8") + fireflies
    )


def scene_sea(uid, rng):
    sparkles = "".join(f'<path d="M{x:.1f} {y:.1f} h{rng.uniform(8, 18):.1f}" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.8"/>'
                       for x, y in [(rng.uniform(0, 300), rng.uniform(112, 160)) for _ in range(14)])
    shells = "".join(f'<path d="M{x:.1f} 186 q5 -9 10 0 Z" fill="#ffd9c7" stroke="#3b2b24" stroke-width="0.8"/>' for x in [rng.uniform(20, 300) for _ in range(4)])
    return (
        f'<rect width="320" height="200" fill="url(#{uid}sky)"/>'
        + fluffy(76, 34, 0.65) + fluffy(250, 30, 0.5)
        + f'<path d="M0 104 H320 V200 H0 Z" fill="url(#{uid}sea)"/>'
        + '<path d="M0 104 H320" stroke="#3b2b24" stroke-width="1.2" stroke-opacity="0.4"/>'
        + sparkles
        + '<path d="M0 176 Q 80 164 160 174 T 320 170 V200 H0 Z" fill="#fbe3b4" stroke="#3b2b24" stroke-width="1.4" stroke-opacity="0.6"/>'
        + shells
    )


SCENE = {"l02-tide-in-out": "sea"}


def frame(theme: str, body: str, ground: str | None = None, name: str = "") -> str:
    uid = re.sub(r"[^a-z0-9]", "", name)[:10] or "m"
    rng = random.Random(name)
    kind = SCENE.get(name) or ("night" if theme == "night" else "day")
    pal_theme = theme if theme in PALETTE else "space"
    bg = scene_night(uid, rng) if kind == "night" else scene_sea(uid, rng) if kind == "sea" else scene_day(uid, pal_theme, rng)
    # 해 · 달 빛 번짐을 앞 소품에서 쓸 수 있게 glow id 를 바꿔 끼움
    body = body.replace("url(#GLOW)", f"url(#{uid}glow)")
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" role="img">'
        + defs(uid, pal_theme)
        + f'<g clip-path="url(#{uid}card)">{bg}{body}</g>'
        + '<rect width="320" height="200" rx="18" fill="none" stroke="#3b2b24" stroke-opacity="0.15"/></svg>\n'
    )


# ── 소품(같은 손그림체) ─────────────────────────

L = 'stroke="#3b2b24" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"'
LT = 'stroke="#3b2b24" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"'


def face(cx, cy, s=1.0, mood="smile"):
    """소품에 붙이는 작은 얼굴(점 눈 · 볼터치 · 입)."""
    eyes = (f'<ellipse cx="{cx-6*s:.1f}" cy="{cy:.1f}" rx="{1.8*s:.1f}" ry="{2.4*s:.1f}" fill="#3b2b24"/>'
            f'<ellipse cx="{cx+6*s:.1f}" cy="{cy:.1f}" rx="{1.8*s:.1f}" ry="{2.4*s:.1f}" fill="#3b2b24"/>')
    if mood == "sleep":
        eyes = (f'<path d="M{cx-9*s:.1f} {cy:.1f} q3 {2.5*s:.1f} 6 0 M{cx+3*s:.1f} {cy:.1f} q3 {2.5*s:.1f} 6 0" fill="none" {LT}/>')
    cheeks = (f'<ellipse cx="{cx-11*s:.1f}" cy="{cy+4*s:.1f}" rx="{3.4*s:.1f}" ry="{2*s:.1f}" fill="#ff9e9e" opacity="0.7"/>'
              f'<ellipse cx="{cx+11*s:.1f}" cy="{cy+4*s:.1f}" rx="{3.4*s:.1f}" ry="{2*s:.1f}" fill="#ff9e9e" opacity="0.7"/>')
    mouth = f'<path d="M{cx-2.5*s:.1f} {cy+4*s:.1f} q{1.25*s:.1f} {2*s:.1f} {2.5*s:.1f} 0 q{1.25*s:.1f} {2*s:.1f} {2.5*s:.1f} 0" fill="none" stroke="#3b2b24" stroke-width="1.3" stroke-linecap="round"/>'
    return eyes + cheeks + mouth


def badge(x, y, text, fill="#ffffff", fg="#e8621a", size=14):
    """둥근 꼬리표 안의 글자."""
    w = len(text) * size * 0.62 + 18
    return (f'<rect x="{x - w/2:.1f}" y="{y - size:.1f}" width="{w:.1f}" height="{size*1.75:.1f}" rx="{size*0.875:.1f}" fill="{fill}" {LT}/>'
            f'<text x="{x}" y="{y + size*0.3:.1f}" text-anchor="middle" font-family="Pretendard, sans-serif" font-size="{size}" font-weight="800" fill="{fg}">{text}</text>')


def label(x, y, text, size=18, fill="#e8621a"):
    return badge(x + len(text) * size * 0.31, y - size * 0.3, text, fg=fill, size=size * 0.8)


def wind_curl(x, y, s=1.0):
    """바람결 리본: 흰 띠 + 끝이 동그랗게 말림."""
    d = f"M{x} {y} C {x+22*s} {y-14*s} {x+44*s} {y+10*s} {x+62*s} {y-4*s} q{10*s} {-10*s} {2*s} {-16*s} q{-8*s} {-2*s} {-6*s} {8*s}"
    d2 = f"M{x+8*s} {y+18*s} C {x+26*s} {y+8*s} {x+40*s} {y+24*s} {x+56*s} {y+14*s}"
    return (f'<path d="{d}" fill="none" stroke="#3b2b24" stroke-width="7" stroke-linecap="round" opacity="0.85"/>'
            f'<path d="{d}" fill="none" stroke="#ffffff" stroke-width="4.4" stroke-linecap="round"/>'
            f'<path d="{d2}" fill="none" stroke="#3b2b24" stroke-width="6" stroke-linecap="round" opacity="0.85"/>'
            f'<path d="{d2}" fill="none" stroke="#dff3ff" stroke-width="3.6" stroke-linecap="round"/>')


def sun(cx, cy, r=18):
    petals = "".join(
        f'<ellipse cx="{cx + math.cos(a)*(r+9):.1f}" cy="{cy + math.sin(a)*(r+9):.1f}" rx="5" ry="3" fill="#ffc94d" {LT} transform="rotate({math.degrees(a):.0f} {cx + math.cos(a)*(r+9):.1f} {cy + math.sin(a)*(r+9):.1f})"/>'
        for a in [k * math.pi / 5 for k in range(10)]
    )
    return (f'<circle cx="{cx}" cy="{cy}" r="{r*2.8}" fill="url(#GLOW)"/>{petals}'
            f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#ffe27a" {L}/>'
            f'<path d="M{cx-r*0.55:.1f} {cy-r*0.45:.1f} q{r*0.3:.1f} {-r*0.3:.1f} {r*0.6:.1f} {-r*0.3:.1f}" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/>'
            + face(cx, cy + r * 0.05, r / 18))


def cloud(cx, cy, s=1.0, fill="#ffffff"):
    return fluffy(cx, cy, s * 0.9) + face(cx - 4 * s, cy - 2 * s, 0.8 * s)


def turbine(x, ground, h=86, angle=10, scale=1.0):
    top = ground - h * scale
    blades = ""
    for k in range(3):
        a = math.radians(angle + k * 120)
        tx, ty = x + math.sin(a) * 42 * scale, top - math.cos(a) * 42 * scale
        nx, ny = math.cos(a) * 5 * scale, math.sin(a) * 5 * scale
        blades += (f'<path d="M{x + nx:.1f} {top + ny:.1f} Q {(x+tx)/2 + nx*1.6:.1f} {(top+ty)/2 + ny*1.6:.1f} {tx:.1f} {ty:.1f} '
                   f'Q {(x+tx)/2 - nx*0.6:.1f} {(top+ty)/2 - ny*0.6:.1f} {x - nx:.1f} {top - ny:.1f} Z" fill="#ffffff" {LT}/>'
                   f'<path d="M{x + (tx-x)*0.82:.1f} {top + (ty-top)*0.82:.1f} L{tx:.1f} {ty:.1f}" stroke="#ff8a7a" stroke-width="{3.6*scale:.1f}" stroke-linecap="round"/>')
    return (f'<path d="M{x-5*scale:.1f} {ground} L{x-2.5*scale:.1f} {top} L{x+2.5*scale:.1f} {top} L{x+5*scale:.1f} {ground} Z" fill="#ffffff" {LT}/>'
            f'<path d="M{x+1.5*scale:.1f} {top + 8} L{x+3*scale:.1f} {ground - 2}" stroke="#dfe7f3" stroke-width="{2.4*scale:.1f}"/>'
            f'<rect x="{x - 6*scale:.1f}" y="{top - 5*scale:.1f}" width="{14*scale:.1f}" height="{9*scale:.1f}" rx="{4*scale:.1f}" fill="#f4f7fb" {LT}/>'
            f'{blades}<circle cx="{x}" cy="{top}" r="{5*scale:.1f}" fill="#ffd66b" {LT}/>')


def pinwheel(cx, cy, r=20, stick=50):
    cols = ["#ff9e9e", "#ffd66b", "#9ed86f", "#8fb4ff"]
    wings = "".join(
        f'<path d="M{cx} {cy} L{cx + r*math.cos(a):.1f} {cy + r*math.sin(a):.1f} Q {cx + r*1.05*math.cos(a+0.55):.1f} {cy + r*1.05*math.sin(a+0.55):.1f} {cx + r*0.75*math.cos(a+1.1):.1f} {cy + r*0.75*math.sin(a+1.1):.1f} Z" fill="{c}" {LT}/>'
        for a, c in zip([k * math.pi / 2 + 0.3 for k in range(4)], cols)
    )
    return (f'<path d="M{cx} {cy} L{cx+4} {cy+stick}" stroke="#c98a4b" stroke-width="5" stroke-linecap="round"/>'
            f'<path d="M{cx} {cy} L{cx+4} {cy+stick}" fill="none" stroke="#3b2b24" stroke-width="1.2" stroke-linecap="round" opacity="0.6"/>'
            f'{wings}<circle cx="{cx}" cy="{cy}" r="3.4" fill="#ffffff" {LT}/>')


def star(cx, cy, r=7, fill="#ffe066"):
    pts = []
    for k in range(10):
        rr = r if k % 2 == 0 else r * 0.5
        a = -math.pi / 2 + k * math.pi / 5
        pts.append(f"{cx + rr*math.cos(a):.1f},{cy + rr*math.sin(a):.1f}")
    return f'<polygon points="{" ".join(pts)}" fill="{fill}" stroke="#3b2b24" stroke-width="1.4" stroke-linejoin="round"/>'


def sparkle(cx, cy, s=6, color="#8fa2ff"):
    return f'<path d="M{cx} {cy-s} Q{cx} {cy} {cx+s} {cy} Q{cx} {cy} {cx} {cy+s} Q{cx} {cy} {cx-s} {cy} Q{cx} {cy} {cx} {cy-s} Z" fill="{color}"/>'


def iss(cx, cy, s=1.0):
    def panel(x0):
        grid = "".join(f'<line x1="{x0 + 6*s*k:.1f}" y1="{cy-9*s:.1f}" x2="{x0 + 6*s*k:.1f}" y2="{cy+9*s:.1f}" stroke="#3b2b24" stroke-width="0.9" opacity="0.7"/>' for k in range(1, 4))
        return (f'<rect x="{x0:.1f}" y="{cy-9*s:.1f}" width="{24*s:.1f}" height="{18*s:.1f}" rx="{2*s:.1f}" fill="#8fb4ff" {LT}/>{grid}'
                f'<line x1="{x0:.1f}" y1="{cy:.1f}" x2="{x0+24*s:.1f}" y2="{cy:.1f}" stroke="#3b2b24" stroke-width="0.9" opacity="0.7"/>'
                f'<path d="M{x0+3*s:.1f} {cy-6*s:.1f} l{5*s:.1f} 0" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/>')
    return (f'<line x1="{cx-14*s:.1f}" y1="{cy:.1f}" x2="{cx+14*s:.1f}" y2="{cy:.1f}" {L}/>' + panel(cx - 38 * s) + panel(cx + 14 * s)
            + f'<rect x="{cx-9*s:.1f}" y="{cy-7*s:.1f}" width="{18*s:.1f}" height="{14*s:.1f}" rx="{6*s:.1f}" fill="#ffe08a" {LT}/>'
            + f'<circle cx="{cx-3*s:.1f}" cy="{cy-1*s:.1f}" r="{2.4*s:.1f}" fill="#8fd3ff" {LT}/>'
            + f'<path d="M{cx+4*s:.1f} {cy-7*s:.1f} l{3*s:.1f} {-6*s:.1f}" {LT}/><circle cx="{cx+7.5*s:.1f}" cy="{cy-14*s:.1f}" r="{1.6*s:.1f}" fill="#ff8a7a"/>')


def moon(cx, cy, r=20, fill="#fff3b0", bg=None):
    return (f'<circle cx="{cx}" cy="{cy}" r="{r*2.4}" fill="url(#GLOW)" opacity="0.65"/>'
            f'<path d="M{cx} {cy-r} A{r} {r} 0 1 0 {cx} {cy+r} A{r*0.72:.1f} {r} 0 1 1 {cx} {cy-r} Z" fill="{fill}" {L}/>'
            f'<circle cx="{cx - r*0.62:.1f}" cy="{cy + r*0.35:.1f}" r="{r*0.12:.1f}" fill="#f2d980"/>'
            + face(cx - r * 0.55, cy - r * 0.05, r / 30, "sleep"))


def mountain(x, ground, w=150, h=100, snow=False):
    """한라산: 둥근 산 · 꼭대기 분화구(백록담) · 숲 점 · 작은 나무 · 눈."""
    cx, top = x + w / 2, ground - h
    body = (f'<path d="M{x} {ground} C {x + w*0.22} {ground - h*0.45} {cx - w*0.22} {top + 6} {cx - 14} {top} '
            f'Q {cx} {top + 7} {cx + 14} {top} C {cx + w*0.22} {top + 6} {x + w*0.78} {ground - h*0.45} {x + w} {ground} Z" fill="#a6d98a" {L}/>')
    shade = (f'<path d="M{cx + 10} {top + 6} C {cx + w*0.2} {top + h*0.35} {x + w*0.82} {ground - h*0.25} {x + w - 6} {ground} L{x + w*0.62} {ground} '
             f'C {x + w*0.66} {ground - h*0.3} {cx + 16} {top + h*0.4} {cx + 10} {top + 6} Z" fill="#8cc472"/>')
    crater = f'<ellipse cx="{cx}" cy="{top + 3}" rx="12" ry="3.4" fill="#7fb6d6" {LT}/>'
    trees = "".join(f'<path d="M{tx:.1f} {ty:.1f} q-5 0 -4 -6 q-1 -6 4 -8 q5 2 4 8 q1 6 -4 6 Z" fill="#5fa85a" {LT}/>'
                    for tx, ty in [(x + w*0.22, ground - 6), (x + w*0.34, ground - 12), (x + w*0.7, ground - 8), (x + w*0.82, ground - 4)])
    cap = ""
    if snow:
        cap = (f'<path d="M{cx - 26} {top + 16} Q {cx - 18} {top + 4} {cx - 13} {top + 1} Q {cx} {top + 8} {cx + 13} {top + 1} Q {cx + 18} {top + 4} {cx + 26} {top + 16} '
               f'q-6 5 -11 0 q-5 5 -10 0 q-5 5 -10 0 q-6 5 -11 0 Z" fill="#ffffff" {LT}/>')
    return body + shade + cap + crater + trees


def thermometer(x, y, level=0.4):
    ticks = "".join(f'<line x1="{x+7}" y1="{y + 10 + 9*k}" x2="{x+11}" y2="{y + 10 + 9*k}" {LT}/>' for k in range(5))
    return (f'<rect x="{x-8}" y="{y}" width="16" height="62" rx="8" fill="#ffffff" {L}/>{ticks}'
            f'<rect x="{x-3.5}" y="{y + 56 - 44*level:.1f}" width="7" height="{44*level+8:.1f}" rx="3.5" fill="#ff8a7a"/>'
            f'<circle cx="{x}" cy="{y+68}" r="12" fill="#ff8a7a" {L}/><circle cx="{x-4}" cy="{y+64}" r="3" fill="#ffffff" opacity="0.8"/>'
            f'<path d="M{x-4} {y+8} v12" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.8"/>')


def clock(cx, cy, r=20, h=2, m=0):
    """자명종: 민트 몸통 · 종 두 개 · 다리 · 눈금 · 바늘."""
    ha = math.radians(h * 30 + m * 0.5 - 90)
    ma = math.radians(m * 6 - 90)
    ticks = "".join(f'<circle cx="{cx + math.cos(a)*r*0.72:.1f}" cy="{cy + math.sin(a)*r*0.72:.1f}" r="1.4" fill="#3b2b24"/>' for a in [k * math.pi / 2 for k in range(4)])
    return (f'<path d="M{cx - r*0.6:.1f} {cy + r*0.8:.1f} l-5 7 M{cx + r*0.6:.1f} {cy + r*0.8:.1f} l5 7" {L}/>'
            f'<path d="M{cx - r*0.95:.1f} {cy - r*0.65:.1f} a{r*0.38:.1f} {r*0.38:.1f} 0 0 1 {r*0.55:.1f} {-r*0.45:.1f} Z" fill="#ffd66b" {LT}/>'
            f'<path d="M{cx + r*0.95:.1f} {cy - r*0.65:.1f} a{r*0.38:.1f} {r*0.38:.1f} 0 0 0 {-r*0.55:.1f} {-r*0.45:.1f} Z" fill="#ffd66b" {LT}/>'
            f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#9fe0cf" {L}/><circle cx="{cx}" cy="{cy}" r="{r*0.82:.1f}" fill="#ffffff" {LT}/>{ticks}'
            f'<line x1="{cx}" y1="{cy}" x2="{cx + math.cos(ha)*r*0.42:.1f}" y2="{cy + math.sin(ha)*r*0.42:.1f}" {L}/>'
            f'<line x1="{cx}" y1="{cy}" x2="{cx + math.cos(ma)*r*0.62:.1f}" y2="{cy + math.sin(ma)*r*0.62:.1f}" stroke="#ff8a7a" stroke-width="2" stroke-linecap="round"/>'
            f'<circle cx="{cx}" cy="{cy}" r="2" fill="#3b2b24"/>')


def compass(cx, cy, r=42, deg=45):
    a = math.radians(deg - 90)
    tip = (cx + math.cos(a) * r * 0.7, cy + math.sin(a) * r * 0.7)
    tail = (cx - math.cos(a) * r * 0.7, cy - math.sin(a) * r * 0.7)
    side = (math.cos(a + math.pi / 2) * 6, math.sin(a + math.pi / 2) * 6)
    letters = "".join(
        f'<text x="{cx + math.cos(t)*r*0.78:.1f}" y="{cy + math.sin(t)*r*0.78 + 4:.1f}" text-anchor="middle" font-family="Pretendard, sans-serif" font-size="11" font-weight="800" fill="#7a5a44">{c}</text>'
        for c, t in zip(["북", "동", "남", "서"], [-math.pi / 2, 0, math.pi / 2, math.pi])
    )
    return (f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#e8b77a" {L}/><circle cx="{cx}" cy="{cy}" r="{r*0.86:.1f}" fill="#fffaf0" {LT}/>{letters}'
            f'<path d="M{tip[0]:.1f} {tip[1]:.1f} L{cx + side[0]:.1f} {cy + side[1]:.1f} L{cx - side[0]:.1f} {cy - side[1]:.1f} Z" fill="#ff7a6b" {LT}/>'
            f'<path d="M{tail[0]:.1f} {tail[1]:.1f} L{cx + side[0]:.1f} {cy + side[1]:.1f} L{cx - side[0]:.1f} {cy - side[1]:.1f} Z" fill="#8fb4ff" {LT}/>'
            f'<circle cx="{cx}" cy="{cy}" r="3.4" fill="#ffd66b" {LT}/>'
            f'<path d="M{cx - r*0.6:.1f} {cy - r*0.45:.1f} q{r*0.2:.1f} {-r*0.25:.1f} {r*0.45:.1f} {-r*0.3:.1f}" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/>')


def earth(cx, cy, r=40, partial=False):
    land = (f'<path d="M{cx - r*0.6:.1f} {cy - r*0.2:.1f} q{r*0.2:.1f} {-r*0.35:.1f} {r*0.45:.1f} {-r*0.2:.1f} q{r*0.15:.1f} {r*0.25:.1f} {-r*0.1:.1f} {r*0.4:.1f} q{-r*0.25:.1f} {r*0.1:.1f} {-r*0.35:.1f} {-r*0.2:.1f} Z" fill="#9ed86f" {LT}/>'
            f'<path d="M{cx + r*0.1:.1f} {cy + r*0.15:.1f} q{r*0.3:.1f} {-r*0.15:.1f} {r*0.45:.1f} {r*0.05:.1f} q{-r*0.05:.1f} {r*0.3:.1f} {-r*0.3:.1f} {r*0.35:.1f} q{-r*0.2:.1f} {-r*0.15:.1f} {-r*0.15:.1f} {-r*0.4:.1f} Z" fill="#9ed86f" {LT}/>')
    return (f'<circle cx="{cx}" cy="{cy}" r="{r*1.2:.1f}" fill="#dff3ff" opacity="0.6"/>'
            f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#7cc8f0" {L}/>{land}'
            f'<path d="M{cx - r*0.55:.1f} {cy - r*0.6:.1f} q{r*0.25:.1f} {-r*0.2:.1f} {r*0.5:.1f} {-r*0.18:.1f}" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.9"/>')


def arrow(x1, y1, x2, y2, fill="#ffb36b"):
    """둥글고 통통한 화살표."""
    a = math.atan2(y2 - y1, x2 - x1)
    nx, ny = -math.sin(a) * 5, math.cos(a) * 5
    bx, by = x2 - math.cos(a) * 12, y2 - math.sin(a) * 12
    return (f'<path d="M{x1 + nx:.1f} {y1 + ny:.1f} L{bx + nx:.1f} {by + ny:.1f} L{bx + nx*2.2:.1f} {by + ny*2.2:.1f} L{x2} {y2} '
            f'L{bx - nx*2.2:.1f} {by - ny*2.2:.1f} L{bx - nx:.1f} {by - ny:.1f} L{x1 - nx:.1f} {y1 - ny:.1f} Z" fill="{fill}" {LT}/>')


def waves(y, color="#8fd3e0"):
    return f'<path d="M0 {y} q20 -10 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 V200 H0 Z" fill="{color}" {LT}/>'


def solar_panel(x, y):
    cells = "".join(f'<line x1="{x + 16*k}" y1="{y}" x2="{x + 16*k - 10}" y2="{y+30}" stroke="#ffffff" stroke-width="1.2" opacity="0.8"/>' for k in range(1, 4))
    return (f'<path d="M{x+22} {y+30} L{x+22} {y+54}" stroke="#9aa3b5" stroke-width="5" stroke-linecap="round"/>'
            f'<path d="M{x} {y} H{x+64} L{x+54} {y+30} H{x-10} Z" fill="#6f8fe0" {L}/>{cells}'
            f'<line x1="{x-5}" y1="{y+15}" x2="{x+59}" y2="{y+15}" stroke="#ffffff" stroke-width="1.2" opacity="0.8"/>'
            f'<path d="M{x+6} {y+5} l12 0" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/>')


def straw_hat(cx, y):
    weave = "".join(f'<path d="M{cx - 30 + 10*k} {y - 2} q2 -10 4 -18" fill="none" stroke="#d9a74a" stroke-width="1.2"/>' for k in range(6))
    return (f'<path d="M{cx - 54} {y} q54 -14 108 0 q8 7 -4 10 q-50 -8 -100 0 q-12 -3 -4 -10 Z" fill="#ffd97a" {L}/>'
            f'<path d="M{cx - 32} {y - 1} q2 -26 32 -28 q30 2 32 28 Z" fill="#ffe08a" {L}/>{weave}'
            f'<path d="M{cx - 33} {y - 6} q33 -6 66 0" fill="none" stroke="#ff8a9a" stroke-width="5" stroke-linecap="round"/>'
            f'<circle cx="{cx + 26}" cy="{y - 8}" r="5" fill="#ffb3c7" {LT}/>')


def sprout_plant(x, ground):
    return (f'<path d="M{x} {ground} V{ground - 64}" stroke="#5fa85a" stroke-width="4" stroke-linecap="round"/>'
            f'<path d="M{x} {ground - 34} q-34 -4 -40 -32 q32 0 40 32 Z" fill="#9ed86f" {L}/><path d="M{x} {ground - 34} q-18 -10 -32 -26" fill="none" stroke="#5fa85a" stroke-width="1.4"/>'
            f'<path d="M{x} {ground - 50} q32 -8 38 -36 q-34 2 -38 36 Z" fill="#b6e58c" {L}/><path d="M{x} {ground - 50} q18 -12 30 -28" fill="none" stroke="#5fa85a" stroke-width="1.4"/>'
            f'<ellipse cx="{x}" cy="{ground + 2}" rx="20" ry="6" fill="#c98a4b" {LT}/>'
            + face(x + 16, ground - 72, 0.7))


GROUND = {"energy": "#ffe7cc", "earth": "#d9efd0", "bio": "#cfeabf", "space": "#dfe3ff", "night": "#4a5794"}

ART = {
    "e01-wind-friend": ("energy", wind_curl(196, 64) + wind_curl(226, 104, 0.8) + mascot(60, 46, 130, "hi"), True),
    "e02-blow-pinwheel": ("energy", mascot(40, 52, 125, "wow") + '<path d="M172 108 q10 -4 16 0 M172 118 q12 0 18 4" fill="none" ' + W + "/>" + pinwheel(226, 84, 26, 66), True),
    "e03-turbine-spinning": ("energy", turbine(218, 168, 110) + turbine(272, 168, 80, 40, 0.7) + mascot(40, 54, 120, "think"), True),
    "e04-wind-direction": ("energy",
                           compass(232, 94, 46, 40) + mascot(34, 56, 118, "hi"), True),
    "e05-next-hour-wind": ("energy", clock(224, 78, 30, 3, 0) + wind_curl(196, 126, 0.8) + mascot(36, 54, 120, "think"), True),
    "e06-double-wind": ("energy", turbine(206, 168, 70, 20, 0.75) + turbine(270, 168, 110, 70) + badge(232, 42, "바람 ×2", size=13)
                        + mascot(24, 62, 112, "wow"), True),
    "e07-daylight-hours": ("energy", '<path d="M150 156 Q 230 10 310 156" fill="none" stroke="#e8a64a" stroke-width="3" stroke-dasharray="6 7" stroke-linecap="round"/>'
                           + sun(230, 72, 18) + mascot(30, 56, 118, "hi"), True),
    "e08-cloud-solar": ("energy", sun(256, 50, 16) + cloud(232, 76, 1.0) + solar_panel(196, 112) + mascot(28, 60, 112, "think"), True),
    "s01-find-iss": ("night", "".join(star(x, y, r) for x, y, r in [(60, 40, 6), (120, 26, 5), (290, 30, 6), (200, 20, 4)])
                     + iss(236, 64, 1.1) + '<path d="M180 92 q24 -14 46 -22" fill="none" stroke="#ffe066" stroke-width="2.4" stroke-dasharray="3 6" stroke-linecap="round"/>'
                     + mascot(40, 62, 118, "wow"), True),
    "s02-iss-where": ("space", earth(236, 214, 70) + '<circle cx="236" cy="150" r="5" fill="#ff8a3d" ' + W2 + "/>"
                      + '<path d="M236 146 L262 70" fill="none" stroke="#3b2b24" stroke-width="2.4" stroke-dasharray="5 6" stroke-linecap="round"/>'
                      + iss(268, 58, 0.9) + mascot(30, 58, 118, "think"), False),
    "s03-iss-speed": ("space", iss(232, 82, 1.2) + "".join(f'<line x1="{150 + k*6}" y1="{66 + k*14}" x2="{186 + k*6}" y2="{66 + k*14}" {W}/>' for k in range(3))
                      + badge(250, 140, "1초에 몇 km?", size=13) + mascot(24, 58, 116, "wow"), False),
    "s04-moon-shape": ("night", moon(236, 82, 34) + "".join(star(x, y, 5) for x, y in [(160, 36), (290, 140), (300, 40)]) + mascot(36, 60, 118, "hi"), True),
    "s05-moonrise": ("night", moon(236, 104, 26) + clock(282, 46, 18, 9, 30)
                     + mascot(30, 62, 116, "think"), True),
    "s06-stars-after-sunset": ("night", '<ellipse cx="160" cy="168" rx="220" ry="46" fill="#ffb38a" opacity="0.4"/>'
                               + "".join(star(x, y, r) for x, y, r in [(180, 40, 7), (230, 70, 5), (270, 34, 6), (300, 90, 4), (150, 90, 4)])
                               + mascot(34, 60, 118, "wow"), True),
    "s07-why-not-fall": ("space", earth(232, 104, 38)
                         + '<ellipse cx="232" cy="104" rx="70" ry="30" fill="none" stroke="#3b2b24" stroke-width="2.4" stroke-dasharray="5 7"/>'
                         + iss(296, 98, 0.6) + mascot(20, 60, 110, "think"), False),
    "s08-hallasan-vs-space": ("space", mountain(170, 172, 140, 80) + arrow(240, 84, 240, 30) + iss(276, 26, 0.6) + badge(272, 64, "400km", size=12)
                              + mascot(26, 62, 112, "think"), True),
    "l01-hallasan-colder": ("earth", mountain(150, 172, 160, 120, snow=True) + thermometer(292, 70, 0.3) + mascot(22, 66, 110, "wow"), True),
    "l02-tide-in-out": ("earth", arrow(230, 136, 282, 136) + arrow(272, 122, 220, 122) + mascot(40, 50, 116, "hi"), False),
    "b01-sun-hat": ("bio", sun(252, 52, 20) + mascot(54, 58, 128, "hi") + straw_hat(118, 108), True),
    "b02-plant-shield": ("bio", sun(270, 46, 16) + sprout_plant(226, 168) + mascot(30, 56, 118, "hi"), True),
}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name, (theme, body, has_ground) in ART.items():
        ground = GROUND["night" if theme == "night" else theme] if has_ground else None
        (OUT / f"{name}.svg").write_text(frame(theme, body, ground, name), encoding="utf-8")
    print(f"{len(ART)}장 저장: {OUT}")



# ── 제주 자연 도감 12장 그림 (web/public/jeju/<장 id>.svg) ─────────────
OUT_JEJU = ROOT / "web" / "public" / "jeju"


def basalt(cx, cy, w=60, h=40):
    holes = "".join(f'<ellipse cx="{cx + dx:.1f}" cy="{cy + dy:.1f}" rx="{r:.1f}" ry="{r*0.8:.1f}" fill="#2a2a30"/>'
                    for dx, dy, r in [(-14, -6, 4), (6, -10, 3), (16, 4, 4.5), (-4, 8, 3.4), (-20, 6, 2.6), (10, 12, 2.4)])
    return (f'<path d="M{cx-w/2} {cy+4} q2 {-h*0.55} {w*0.3} {-h*0.6} q{w*0.25} {-h*0.12} {w*0.45} {h*0.05} q{w*0.2} {h*0.25} {w*0.05} {h*0.55} q{-w*0.4} {h*0.25} {-w*0.8} {h*0.05} Z" fill="#5b5b66" {L}/>'
            f'{holes}<path d="M{cx-w*0.3:.1f} {cy-h*0.35:.1f} q{w*0.15:.1f} {-h*0.1:.1f} {w*0.3:.1f} {-h*0.05:.1f}" fill="none" stroke="#9a9aa8" stroke-width="2.2" stroke-linecap="round"/>')


def stone_wall(x, ground, n=7):
    out = ""
    for row in range(3):
        for k in range(n - row):
            sx, sy = x + k * 20 + row * 10, ground - 12 - row * 15
            out += f'<path d="M{sx} {sy} q2 -10 10 -10 q9 1 10 9 q-1 8 -10 8 q-9 0 -10 -7 Z" fill="{["#55555f", "#64646e", "#4b4b55"][(k + row) % 3]}" {LT}/>'
            out += f'<circle cx="{sx + 7}" cy="{sy - 3}" r="1.4" fill="#2a2a30"/>'
    return out


def tewak(cx, cy, r=13):
    """해녀의 주황색 테왁(물에 뜨는 공)과 망사리."""
    return (f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#ff9a3d" {L}/><path d="M{cx-r*0.5} {cy-r*0.4} q{r*0.3} {-r*0.3} {r*0.6} {-r*0.25}" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>'
            f'<path d="M{cx-r*0.8} {cy+r*0.7} q{r*0.8} {r*1.8} {r*1.6} 0" fill="#d8f3f8" opacity="0.7" {LT}/>')


def goggles(x, y):
    return (f'<path d="M{x-30} {y} q30 -6 60 0" fill="none" stroke="#3b2b24" stroke-width="4" stroke-linecap="round"/>'
            f'<circle cx="{x-12}" cy="{y}" r="9" fill="#bfe9ff" fill-opacity="0.8" {L}/><circle cx="{x+12}" cy="{y}" r="9" fill="#bfe9ff" fill-opacity="0.8" {L}/>'
            f'<path d="M{x-15} {y-4} l4 -2 M{x+9} {y-4} l4 -2" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>')


def spring_pool(cx, ground):
    drops = "".join(f'<path d="M{cx + dx} {ground - 40 - dy} q-5 8 0 11 q5 -3 0 -11 Z" fill="#8fd3ff" {LT}/>' for dx, dy in [(-10, 0), (8, 10), (20, -4)])
    return (basalt(cx - 30, ground - 18, 50, 34) + basalt(cx + 34, ground - 16, 44, 30)
            + f'<ellipse cx="{cx}" cy="{ground - 2}" rx="44" ry="10" fill="#8fd3ff" {L}/>'
            + f'<path d="M{cx-24} {ground-4} q8 -3 16 0 M{cx+6} {ground} q8 -3 16 0" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>' + drops)


def oreums(x, ground):
    out = ""
    for ox, w, h, c in [(x, 90, 46, "#b6dc9c"), (x + 60, 110, 62, "#a2d389"), (x + 140, 80, 40, "#b6dc9c")]:
        out += (f'<path d="M{ox} {ground} Q {ox + w*0.2} {ground - h} {ox + w/2} {ground - h} Q {ox + w*0.8} {ground - h} {ox + w} {ground} Z" fill="{c}" {L}/>'
                f'<ellipse cx="{ox + w/2}" cy="{ground - h + 3}" rx="{w*0.16:.1f}" ry="3" fill="#8cc472" {LT}/>')
    return out


def forest(x, ground, n=6):
    out = ""
    for k in range(n):
        tx, s = x + k * 22, 0.8 + (k % 3) * 0.2
        out += (f'<path d="M{tx} {ground} v{-14*s:.1f}" stroke="#8a5a32" stroke-width="3" stroke-linecap="round"/>'
                f'<circle cx="{tx}" cy="{ground - 24*s:.1f}" r="{13*s:.1f}" fill="{["#5fa85a", "#78bd5f", "#4f9a55"][k % 3]}" {LT}/>'
                f'<circle cx="{tx - 4*s:.1f}" cy="{ground - 28*s:.1f}" r="{3*s:.1f}" fill="#ffffff" opacity="0.35"/>')
    return out + basalt(x + 40, ground - 4, 34, 18) + basalt(x + 100, ground - 2, 30, 16)


def fir_tree(cx, ground, s=1.0):
    tiers = "".join(f'<path d="M{cx} {ground - (30 + 22*k)*s:.1f} l{-(26 - 6*k)*s:.1f} {24*s:.1f} h{(52 - 12*k)*s:.1f} Z" fill="#4f8f5a" {LT}/>'
                    f'<path d="M{cx-(18-5*k)*s:.1f} {ground - (10 + 22*k)*s:.1f} q{(18-5*k)*s:.1f} {-5*s:.1f} {(36-10*k)*s:.1f} 0" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>' for k in range(3))
    cones = f'<ellipse cx="{cx+8*s:.1f}" cy="{ground - 52*s:.1f}" rx="{3*s:.1f}" ry="{5*s:.1f}" fill="#8f6ad8" {LT}/>'
    return f'<rect x="{cx-3*s:.1f}" y="{ground - 12*s:.1f}" width="{6*s:.1f}" height="{12*s:.1f}" fill="#8a5a32" {LT}/>' + tiers + cones


def big_star(cx, cy, r=12):
    return f'<circle cx="{cx}" cy="{cy}" r="{r*3.5}" fill="url(#GLOW)"/>' + star(cx, cy, r, "#fff1a8") + face(cx, cy + 1, r / 22)


def cubesat(cx, cy, s=1.0):
    return (f'<rect x="{cx-12*s:.1f}" y="{cy-12*s:.1f}" width="{24*s:.1f}" height="{24*s:.1f}" rx="{3*s:.1f}" fill="#ffe08a" {L}/>'
            f'<rect x="{cx-36*s:.1f}" y="{cy-8*s:.1f}" width="{22*s:.1f}" height="{16*s:.1f}" rx="2" fill="#8fb4ff" {LT}/>'
            f'<rect x="{cx+14*s:.1f}" y="{cy-8*s:.1f}" width="{22*s:.1f}" height="{16*s:.1f}" rx="2" fill="#8fb4ff" {LT}/>'
            f'<line x1="{cx-25*s:.1f}" y1="{cy-8*s:.1f}" x2="{cx-25*s:.1f}" y2="{cy+8*s:.1f}" stroke="#3b2b24" stroke-width="0.9"/>'
            f'<line x1="{cx+25*s:.1f}" y1="{cy-8*s:.1f}" x2="{cx+25*s:.1f}" y2="{cy+8*s:.1f}" stroke="#3b2b24" stroke-width="0.9"/>'
            + face(cx, cy, 0.55 * s))


JEJU_ART = {
    "haenyeo-tide": ("earth", tewak(250, 132) + mascot(40, 50, 116, "hi") + goggles(98, 108) + arrow(200, 160, 290, 160, "#8fd3ff"), "sea"),
    "offshore-wind": ("earth", turbine(200, 118, 70, 15, 0.8) + turbine(250, 116, 84, 60) + turbine(294, 118, 66, 30, 0.7) + mascot(30, 52, 112, "wow"), "sea"),
    "basalt-holes": ("earth", basalt(232, 140, 110, 70) + sparkle(274, 92, 6, "#ffffff") + mascot(30, 56, 116, "wow"), "day"),
    "stone-wall": ("energy", stone_wall(170, 172, 7) + wind_curl(186, 70, 1.0) + mascot(26, 58, 112, "hi"), "day"),
    "spring-water": ("earth", spring_pool(238, 168) + mascot(26, 58, 114, "wow"), "day"),
    "oreum": ("earth", oreums(140, 168) + mascot(20, 62, 110, "hi"), "day"),
    "gotjawal": ("bio", forest(170, 170, 6) + butterfly(240, 70, "#c9b5ff") + mascot(22, 58, 112, "think"), "day"),
    "solar-island": ("energy", sun(270, 44, 16) + solar_panel(176, 116) + solar_panel(244, 124) + mascot(24, 58, 112, "hi"), "day"),
    "korean-fir": ("bio", mountain(150, 172, 160, 120, snow=True) + fir_tree(206, 170, 0.9) + fir_tree(258, 172, 0.75) + mascot(14, 66, 104, "wow"), "day"),
    "canopus": ("night", big_star(250, 128, 12) + '<path d="M0 150 H320" stroke="#c9d2ff" stroke-width="1" stroke-dasharray="3 5" opacity="0.6"/>' + mascot(30, 60, 116, "wow"), "night"),
    "iss-over-jeju": ("night", iss(232, 58, 1.1) + '<path d="M120 120 Q 220 20 320 80" fill="none" stroke="#ffe066" stroke-width="2" stroke-dasharray="3 6" stroke-linecap="round"/>' + mascot(30, 62, 116, "hi"), "night"),
    "small-satellite": ("space", cubesat(236, 76, 1.3) + earth(270, 210, 60) + badge(236, 124, "작은 위성", size=12) + mascot(24, 58, 114, "wow"), "day"),
}


def main_jeju():
    OUT_JEJU.mkdir(parents=True, exist_ok=True)
    for name, (theme, body, kind) in JEJU_ART.items():
        SCENE[name] = kind
        (OUT_JEJU / f"{name}.svg").write_text(frame(theme if kind != "night" else "night", body, None, name), encoding="utf-8")
    print(f"도감 {len(JEJU_ART)}장 저장: {OUT_JEJU}")



# ── 바람귤 놀이터 카드 그림 (web/public/play/<이름>.svg) ─────────────
OUT_PLAY = ROOT / "web" / "public" / "play"


def binoculars(cx, cy):
    return (f'<circle cx="{cx-9}" cy="{cy}" r="9" fill="#6f7a99" {L}/><circle cx="{cx+9}" cy="{cy}" r="9" fill="#6f7a99" {L}/>'
            f'<circle cx="{cx-9}" cy="{cy}" r="5" fill="#bfe9ff" {LT}/><circle cx="{cx+9}" cy="{cy}" r="5" fill="#bfe9ff" {LT}/>'
            f'<rect x="{cx-3}" y="{cy-5}" width="6" height="8" rx="2" fill="#6f7a99" {LT}/>')


def notebook(cx, cy):
    lines = "".join(f'<line x1="{cx-22}" y1="{cy - 10 + 8*k}" x2="{cx+18}" y2="{cy - 10 + 8*k}" stroke="#c9d6e8" stroke-width="1.6"/>' for k in range(4))
    return (f'<rect x="{cx-30}" y="{cy-24}" width="60" height="46" rx="6" fill="#ffffff" {L}/>{lines}'
            f'<rect x="{cx-30}" y="{cy-24}" width="8" height="46" rx="3" fill="#ffb3b3" {LT}/>'
            f'<path d="M{cx-12} {cy+2} l6 6 l12 -14" fill="none" stroke="#5fa85a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path d="M{cx+24} {cy-30} l12 -12 l5 5 l-12 12 Z" fill="#ffd66b" {LT}/>')


def flag(x, ground):
    return (f'<path d="M{x} {ground} V{ground-80}" stroke="#8a5a32" stroke-width="4" stroke-linecap="round"/>'
            f'<path d="M{x} {ground-80} q24 -6 40 4 q-14 10 0 22 q-18 -8 -40 0 Z" fill="#ff8a7a" {L}/>' + star(x + 18, ground - 68, 6))


def flask(cx, cy):
    return (f'<path d="M{cx-8} {cy-30} h16 v14 l18 30 q4 10 -8 10 h-36 q-12 0 -8 -10 l18 -30 Z" fill="#ffffff" {L}/>'
            f'<path d="M{cx-17} {cy+2} h34 l9 14 q3 8 -6 8 h-40 q-9 0 -6 -8 Z" fill="#9fe0cf"/>'
            f'<circle cx="{cx-4}" cy="{cy+12}" r="3" fill="#ffffff"/><circle cx="{cx+7}" cy="{cy+6}" r="2" fill="#ffffff"/>'
            f'<circle cx="{cx+2}" cy="{cy-40}" r="4" fill="#c9f1e6" {LT}/><circle cx="{cx-6}" cy="{cy-50}" r="3" fill="#c9f1e6" {LT}/>')


PLAY_ART = {
    "windmill": ("energy", "day", mascot(40, 52, 125, "wow") + wind_curl(150, 96, 0.6) + pinwheel(226, 84, 28, 66)),
    "iss": ("night", "night", iss(236, 56, 1.0) + '<path d="M150 96 Q 200 60 236 60" fill="none" stroke="#ffe066" stroke-width="2" stroke-dasharray="3 6" stroke-linecap="round"/>'
            + mascot(40, 60, 120, "wow") + binoculars(100, 112)),
    "diary": ("bio", "day", notebook(236, 110) + mascot(36, 56, 120, "think")),
    "missions": ("energy", "day", flag(240, 170) + sparkle(270, 70, 6, "#ffd66b") + mascot(40, 56, 120, "hi")),
    "labs": ("space", "day", flask(240, 118) + sparkle(276, 60, 6, "#8fa2ff") + mascot(36, 56, 120, "wow")),
}


def main_play():
    OUT_PLAY.mkdir(parents=True, exist_ok=True)
    for name, (theme, kind, body) in PLAY_ART.items():
        key = f"play-{name}"
        SCENE[key] = kind
        (OUT_PLAY / f"{name}.svg").write_text(frame(theme if kind != "night" else "night", body, None, key), encoding="utf-8")
    print(f"놀이터 {len(PLAY_ART)}장 저장: {OUT_PLAY}")


if __name__ == "__main__":
    main()
    main_jeju()
    main_play()
