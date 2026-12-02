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


def frame(theme: str, body: str, ground: str | None = None) -> str:
    bg, deep = THEME[theme]
    dots = "".join(
        f'<circle cx="{(k * 53) % 320}" cy="{(k * 37) % 200}" r="2" fill="{deep}"/>' for k in range(1, 18)
    )
    g = f'<path d="M0 168 Q 80 156 160 166 T 320 160 V200 H0 Z" fill="{ground}"/>' if ground else ""
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" role="img">'
        f'<rect width="320" height="200" rx="18" fill="{bg}"/>{dots}{g}{body}</svg>\n'
    )


# ── 소품(같은 손그림체) ─────────────────────────

def wind_curl(x, y, s=1.0):
    return (f'<path d="M{x} {y} q{20*s} {-12*s} {38*s} 0 q{10*s} {8*s} 0 {14*s}" fill="none" {W}/>'
            f'<path d="M{x+6*s} {y+16*s} h{30*s}" fill="none" {W}/>')


def sun(cx, cy, r=18):
    rays = "".join(
        f'<line x1="{cx + math.cos(a) * (r + 6):.1f}" y1="{cy + math.sin(a) * (r + 6):.1f}" '
        f'x2="{cx + math.cos(a) * (r + 13):.1f}" y2="{cy + math.sin(a) * (r + 13):.1f}" {W}/>'
        for a in [k * math.pi / 4 for k in range(8)]
    )
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#ffd66b" {W}/>{rays}'


def cloud(cx, cy, s=1.0, fill="#ffffff"):
    return (f'<path d="M{cx-34*s} {cy+10*s} q{-14*s} {-2*s} {-10*s} {-16*s} q{4*s} {-14*s} {20*s} {-10*s} '
            f'q{6*s} {-18*s} {28*s} {-14*s} q{18*s} {2*s} {20*s} {16*s} q{14*s} {2*s} {12*s} {14*s} '
            f'q{-2*s} {10*s} {-14*s} {10*s} Z" fill="{fill}" {W}/>')


def turbine(x, ground, h=86, angle=10, scale=1.0):
    top = ground - h * scale
    blades = "".join(
        f'<path d="M{x} {top} L{x + math.sin(math.radians(angle + k * 120)) * 40 * scale:.1f} '
        f'{top - math.cos(math.radians(angle + k * 120)) * 40 * scale:.1f}" fill="none" stroke="#ffffff" stroke-width="{8*scale:.1f}" stroke-linecap="round"/>'
        f'<path d="M{x} {top} L{x + math.sin(math.radians(angle + k * 120)) * 40 * scale:.1f} '
        f'{top - math.cos(math.radians(angle + k * 120)) * 40 * scale:.1f}" fill="none" stroke="{LINE}" stroke-width="1.6" stroke-linecap="round"/>'
        for k in range(3)
    )
    return (f'<path d="M{x-4*scale} {ground} L{x-2*scale} {top} L{x+2*scale} {top} L{x+4*scale} {ground} Z" fill="#ffffff" {W2}/>'
            f'{blades}<circle cx="{x}" cy="{top}" r="{5*scale}" fill="#ffffff" {W2}/>')


def pinwheel(cx, cy, r=20, stick=50):
    cols = ["#ff9e9e", "#ffd66b", "#9ed86f", "#8fb4ff"]
    wings = "".join(
        f'<path d="M{cx} {cy} L{cx + r*math.cos(a):.1f} {cy + r*math.sin(a):.1f} '
        f'L{cx + r*math.cos(a+0.9):.1f} {cy + r*math.sin(a+0.9):.1f} Z" fill="{c}" {W2}/>'
        for a, c in zip([k * math.pi / 2 + 0.3 for k in range(4)], cols)
    )
    return f'<line x1="{cx}" y1="{cy}" x2="{cx+4}" y2="{cy+stick}" {W}/>{wings}<circle cx="{cx}" cy="{cy}" r="3" fill="#fff" {W2}/>'


def star(cx, cy, r=7, fill="#ffe066"):
    pts = []
    for k in range(10):
        rr = r if k % 2 == 0 else r * 0.45
        a = -math.pi / 2 + k * math.pi / 5
        pts.append(f"{cx + rr*math.cos(a):.1f},{cy + rr*math.sin(a):.1f}")
    return f'<polygon points="{" ".join(pts)}" fill="{fill}" {W2}/>'


def sparkle(cx, cy, s=6, color="#8fa2ff"):
    return f'<path d="M{cx} {cy-s} V{cy+s} M{cx-s} {cy} H{cx+s}" stroke="{color}" stroke-width="2.6" stroke-linecap="round"/>'


def iss(cx, cy, s=1.0):
    return (f'<rect x="{cx-30*s}" y="{cy-8*s}" width="{18*s}" height="{16*s}" rx="2" fill="#8fb4ff" {W2}/>'
            f'<rect x="{cx+12*s}" y="{cy-8*s}" width="{18*s}" height="{16*s}" rx="2" fill="#8fb4ff" {W2}/>'
            f'<line x1="{cx-12*s}" y1="{cy}" x2="{cx+12*s}" y2="{cy}" {W2}/>'
            f'<rect x="{cx-7*s}" y="{cy-6*s}" width="{14*s}" height="{12*s}" rx="4" fill="#ffffff" {W2}/>')


def moon(cx, cy, r=20, fill="#fff3b0", bg="#2e3a6e"):
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}" {W2}/><circle cx="{cx+r*0.45}" cy="{cy-r*0.2}" r="{r*0.9}" fill="{bg}"/>'


def mountain(x, ground, w=150, h=100, snow=False):
    peak = (x + w / 2, ground - h)
    body = f'<path d="M{x} {ground} Q {x+w*0.3} {ground-h*0.55} {peak[0]-8} {peak[1]+4} Q {peak[0]} {peak[1]-4} {peak[0]+8} {peak[1]+4} Q {x+w*0.7} {ground-h*0.55} {x+w} {ground} Z" fill="#b9dca0" {W}/>'
    cap = (f'<path d="M{peak[0]-20} {peak[1]+22} Q {peak[0]-6} {peak[1]-2} {peak[0]} {peak[1]-1} Q {peak[0]+6} {peak[1]-2} {peak[0]+20} {peak[1]+22} '
           f'q-7 6 -13 0 q-7 6 -14 0 q-7 6 -13 0 Z" fill="#ffffff" {W2}/>') if snow else ""
    return body + cap


def thermometer(x, y, level=0.4):
    return (f'<rect x="{x-7}" y="{y}" width="14" height="58" rx="7" fill="#ffffff" {W2}/>'
            f'<rect x="{x-3}" y="{y + 54 - 44*level}" width="6" height="{44*level+6}" rx="3" fill="#ff8a7a"/>'
            f'<circle cx="{x}" cy="{y+64}" r="11" fill="#ff8a7a" {W2}/>')


def clock(cx, cy, r=20, h=2, m=0):
    ha = math.radians(h * 30 + m * 0.5 - 90)
    ma = math.radians(m * 6 - 90)
    return (f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#ffffff" {W}/>'
            f'<line x1="{cx}" y1="{cy}" x2="{cx + math.cos(ha)*r*0.5:.1f}" y2="{cy + math.sin(ha)*r*0.5:.1f}" {W}/>'
            f'<line x1="{cx}" y1="{cy}" x2="{cx + math.cos(ma)*r*0.75:.1f}" y2="{cy + math.sin(ma)*r*0.75:.1f}" {W2}/>')


def arrow(x1, y1, x2, y2):
    a = math.atan2(y2 - y1, x2 - x1)
    h1 = (x2 - 10 * math.cos(a - 0.5), y2 - 10 * math.sin(a - 0.5))
    h2 = (x2 - 10 * math.cos(a + 0.5), y2 - 10 * math.sin(a + 0.5))
    return (f'<path d="M{x1} {y1} L{x2} {y2} M{h1[0]:.1f} {h1[1]:.1f} L{x2} {y2} L{h2[0]:.1f} {h2[1]:.1f}" fill="none" {W}/>')


def label(x, y, text, size=18, fill=LINE):
    return f'<text x="{x}" y="{y}" font-family="Pretendard, sans-serif" font-size="{size}" font-weight="800" fill="{fill}">{text}</text>'


def waves(y, color="#8fd3e0"):
    return (f'<path d="M0 {y} q20 -10 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 V200 H0 Z" fill="{color}" {W2}/>')


def solar_panel(x, y):
    cells = "".join(f'<line x1="{x + 16*k}" y1="{y}" x2="{x + 16*k - 10}" y2="{y+30}" stroke="#3b2b24" stroke-width="1.4"/>' for k in range(1, 4))
    return (f'<path d="M{x} {y} H{x+64} L{x+54} {y+30} H{x-10} Z" fill="#6f8fe0" {W2}/>{cells}'
            f'<line x1="{x+22}" y1="{y+30}" x2="{x+22}" y2="{y+52}" {W}/>')


# ── 미션 20장 ─────────────────────────────────

GROUND = {"energy": "#ffe7cc", "earth": "#d9efd0", "bio": "#cfeabf", "space": "#dfe3ff", "night": "#4a5794"}

ART = {
    "e01-wind-friend": ("energy", wind_curl(196, 64) + wind_curl(226, 104, 0.8) + mascot(60, 46, 130, "hi"), True),
    "e02-blow-pinwheel": ("energy", mascot(40, 52, 125, "wow") + '<path d="M172 108 q10 -4 16 0 M172 118 q12 0 18 4" fill="none" ' + W + "/>" + pinwheel(226, 84, 26, 66), True),
    "e03-turbine-spinning": ("energy", turbine(218, 168, 110) + turbine(272, 168, 80, 40, 0.7) + mascot(40, 54, 120, "think"), True),
    "e04-wind-direction": ("energy",
                           '<circle cx="230" cy="92" r="46" fill="#ffffff" ' + W + "/>" + label(222, 60, "N", 16) + arrow(206, 116, 254, 68)
                           + mascot(34, 56, 118, "hi"), True),
    "e05-next-hour-wind": ("energy", clock(224, 78, 30, 3, 0) + wind_curl(196, 126, 0.8) + mascot(36, 54, 120, "think"), True),
    "e06-double-wind": ("energy", turbine(206, 168, 70, 20, 0.75) + turbine(270, 168, 110, 70) + label(222, 46, "×2", 22, "#e8621a")
                        + mascot(24, 62, 112, "wow"), True),
    "e07-daylight-hours": ("energy", '<path d="M150 156 Q 230 10 310 156" fill="none" stroke="#e8a64a" stroke-width="3" stroke-dasharray="6 7" stroke-linecap="round"/>'
                           + sun(230, 72, 18) + mascot(30, 56, 118, "hi"), True),
    "e08-cloud-solar": ("energy", sun(250, 54, 18) + cloud(236, 74, 1.0) + solar_panel(196, 116) + mascot(28, 60, 112, "think"), True),
    "s01-find-iss": ("night", "".join(star(x, y, r) for x, y, r in [(60, 40, 6), (120, 26, 5), (290, 30, 6), (200, 20, 4)])
                     + iss(236, 64, 1.1) + '<path d="M180 92 q24 -14 46 -22" fill="none" stroke="#ffe066" stroke-width="2.4" stroke-dasharray="3 6" stroke-linecap="round"/>'
                     + mascot(40, 62, 118, "wow"), True),
    "s02-iss-where": ("space", '<path d="M150 200 Q 236 120 320 200 Z" fill="#9ed2ff" ' + W + "/>" + '<circle cx="236" cy="150" r="5" fill="#ff8a3d" ' + W2 + "/>"
                      + '<path d="M236 146 L262 70" fill="none" stroke="#3b2b24" stroke-width="2.4" stroke-dasharray="5 6" stroke-linecap="round"/>'
                      + iss(268, 58, 0.9) + mascot(30, 58, 118, "think"), False),
    "s03-iss-speed": ("space", iss(232, 82, 1.2) + "".join(f'<line x1="{150 + k*6}" y1="{66 + k*14}" x2="{186 + k*6}" y2="{66 + k*14}" {W}/>' for k in range(3))
                      + label(206, 140, "1초에 몇 km?", 15) + mascot(24, 58, 116, "wow"), False),
    "s04-moon-shape": ("night", moon(236, 82, 34) + "".join(star(x, y, 5) for x, y in [(160, 36), (290, 140), (300, 40)]) + mascot(36, 60, 118, "hi"), True),
    "s05-moonrise": ("night", moon(236, 112, 26) + '<path d="M0 138 Q 160 128 320 138 V200 H0 Z" fill="#4a5794"/>' + clock(282, 46, 18, 9, 30)
                     + mascot(30, 62, 116, "think"), True),
    "s06-stars-after-sunset": ("night", '<path d="M0 150 Q 160 120 320 150 V200 H0 Z" fill="#ffb38a"/>'
                               + "".join(star(x, y, r) for x, y, r in [(180, 40, 7), (230, 70, 5), (270, 34, 6), (300, 90, 4), (150, 90, 4)])
                               + mascot(34, 60, 118, "wow"), True),
    "s07-why-not-fall": ("space", '<circle cx="232" cy="104" r="40" fill="#9ed2ff" ' + W + "/>"
                         + '<ellipse cx="232" cy="104" rx="70" ry="30" fill="none" stroke="#3b2b24" stroke-width="2.4" stroke-dasharray="5 7"/>'
                         + iss(296, 98, 0.6) + mascot(20, 60, 110, "think"), False),
    "s08-hallasan-vs-space": ("space", mountain(170, 172, 140, 80) + arrow(240, 84, 240, 30) + iss(276, 26, 0.6) + label(250, 62, "400km", 14)
                              + mascot(26, 62, 112, "think"), True),
    "l01-hallasan-colder": ("earth", mountain(150, 172, 160, 120, snow=True) + thermometer(292, 70, 0.3) + mascot(22, 66, 110, "wow"), True),
    "l02-tide-in-out": ("earth", waves(126) + arrow(230, 110, 280, 110) + arrow(270, 96, 220, 96) + mascot(40, 30, 116, "hi"), False),
    "b01-sun-hat": ("bio", sun(252, 52, 20)
                    + mascot(54, 58, 128, "hi")
                    + '<path d="M84 108 q34 -30 68 0 Z" fill="#ffe08a" ' + W + "/>"
                    + '<path d="M66 108 q52 -8 104 0 q6 6 -4 8 q-48 -6 -96 0 q-10 -2 -4 -8 Z" fill="#ffd66b" ' + W + "/>"
                    + '<path d="M90 100 q28 -6 56 0" fill="none" stroke="#ff9e9e" stroke-width="5" stroke-linecap="round"/>', True),
    "b02-plant-shield": ("bio", sun(270, 46, 16)
                         + '<path d="M222 168 V 104" fill="none" ' + W + "/>"
                         + '<path d="M222 132 q-30 -6 -34 -30 q28 0 34 30 Z M222 118 q28 -8 34 -32 q-30 2 -34 32 Z" fill="#9ed86f" ' + W2 + "/>"
                         + mascot(30, 56, 118, "hi"), True),
}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name, (theme, body, has_ground) in ART.items():
        ground = GROUND["night" if theme == "night" else theme] if has_ground else None
        (OUT / f"{name}.svg").write_text(frame(theme, body, ground), encoding="utf-8")
    print(f"{len(ART)}장 저장: {OUT}")


if __name__ == "__main__":
    main()
