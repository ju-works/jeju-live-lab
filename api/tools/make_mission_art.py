"""탐구 미션 카드 그림 20장을 코드로 그립니다(SVG). 개발할 때 한 번만 실행합니다.

실행(api 폴더):  .venv/Scripts/python tools/make_mission_art.py
결과: web/public/missions/*.svg

왜 직접 그리나: 인터넷의 사진·그림은 저작권과 이용 조건을 하나하나 확인해야 합니다.
이 그림들은 이 저장소에서 처음부터 만든 것이라 다른 사람의 저작권이 없고, CC0(누구나 자유롭게 사용)로 둡니다.
모양은 단순한 도형(원, 선, 다각형)만 씁니다.
"""

import math
from pathlib import Path

OUT = Path(__file__).resolve().parents[2] / "web" / "public" / "missions"

# 연구소별 바탕색 (기획안과 같은 색 계열)
THEME = {
    "energy": ("#fde6d3", "#f6b98a", "#c9500c"),
    "space": ("#dfe4ff", "#9aa8ff", "#2f45c4"),
    "earth": ("#d7ecf1", "#8fc3d1", "#2d6b89"),
    "bio": ("#dcefdc", "#9fd1a1", "#2a7449"),
}
INK = "#1c2327"


def frame(theme: str, body: str) -> str:
    light, mid, deep = THEME[theme]
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" role="img">
<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{light}"/><stop offset="1" stop-color="{mid}"/></linearGradient></defs>
<rect width="320" height="200" rx="18" fill="url(#bg)"/>
{body}
</svg>
"""


def sun(cx, cy, r, color="#ffb627", rays=True):
    s = f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{color}"/>'
    if rays:
        for k in range(12):
            a = k * math.pi / 6
            x1, y1 = cx + math.cos(a) * (r + 6), cy + math.sin(a) * (r + 6)
            x2, y2 = cx + math.cos(a) * (r + 16), cy + math.sin(a) * (r + 16)
            s += f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{color}" stroke-width="5" stroke-linecap="round"/>'
    return s


def cloud(cx, cy, s=1.0, color="#ffffff", opacity=0.95):
    return (f'<g fill="{color}" opacity="{opacity}"><ellipse cx="{cx}" cy="{cy}" rx="{38*s:.0f}" ry="{16*s:.0f}"/>'
            f'<circle cx="{cx-14*s:.0f}" cy="{cy-10*s:.0f}" r="{16*s:.0f}"/><circle cx="{cx+10*s:.0f}" cy="{cy-16*s:.0f}" r="{20*s:.0f}"/></g>')


def turbine(x, ground, h=90, angle=0, color="#ffffff"):
    top = ground - h
    s = f'<path d="M{x-3} {ground} L{x-1.5} {top} L{x+1.5} {top} L{x+3} {ground} Z" fill="{color}" stroke="{INK}" stroke-width="1.5"/>'
    for k in range(3):
        a = math.radians(angle + k * 120)
        bx, by = x + math.sin(a) * 42, top - math.cos(a) * 42
        s += f'<line x1="{x}" y1="{top}" x2="{bx:.1f}" y2="{by:.1f}" stroke="{color}" stroke-width="7" stroke-linecap="round"/>'
        s += f'<line x1="{x}" y1="{top}" x2="{bx:.1f}" y2="{by:.1f}" stroke="{INK}" stroke-width="1" stroke-linecap="round" opacity="0.4"/>'
    s += f'<circle cx="{x}" cy="{top}" r="6" fill="{color}" stroke="{INK}" stroke-width="1.5"/>'
    return s


def hill(color="#5b8a4a", y=170):
    return f'<path d="M0 {y} Q80 {y-30} 160 {y-8} T320 {y-14} V200 H0 Z" fill="{color}"/>'


def hallasan(color="#3d5946", snow=False):
    s = f'<path d="M20 175 Q110 150 150 80 Q160 66 170 80 Q210 150 300 175 V200 H20 Z" fill="{color}"/>'
    if snow:
        s += '<path d="M138 98 Q150 76 160 72 Q170 76 182 98 Q170 92 160 100 Q150 92 138 98 Z" fill="#ffffff"/>'
    return s


def waves(y=150, color="#2d6b89", light="#5fb1c4"):
    s = f'<rect x="0" y="{y}" width="320" height="{200-y}" fill="{color}"/>'
    for row in range(3):
        yy = y + 12 + row * 14
        d = f"M0 {yy} " + " ".join(f"q20 -8 40 0 t40 0" for _ in range(4))
        s += f'<path d="{d}" fill="none" stroke="{light}" stroke-width="3" stroke-linecap="round" opacity="0.8"/>'
    return s


def iss(cx, cy, s=1.0):
    return (f'<g transform="translate({cx} {cy}) scale({s})">'
            f'<rect x="-60" y="-14" width="34" height="28" fill="#2f45c4" stroke="{INK}" stroke-width="2"/>'
            f'<rect x="26" y="-14" width="34" height="28" fill="#2f45c4" stroke="{INK}" stroke-width="2"/>'
            f'<line x1="-26" y1="0" x2="26" y2="0" stroke="{INK}" stroke-width="4"/>'
            f'<rect x="-12" y="-9" width="24" height="18" rx="4" fill="#e9ecf5" stroke="{INK}" stroke-width="2"/>'
            f'<line x1="-60" y1="-5" x2="-26" y2="-5" stroke="#9aa8ff" stroke-width="1"/><line x1="26" y1="5" x2="60" y2="5" stroke="#9aa8ff" stroke-width="1"/></g>')


def moon(cx, cy, r, phase):
    """phase 0 삭 · 0.25 상현(오른쪽 밝음) · 0.5 보름 · 0.75 하현(왼쪽 밝음)."""
    s = f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#39425a"/>'
    k = math.cos(phase * 2 * math.pi)  # 1 삭 → -1 보름
    right = phase < 0.5
    sweep_outer = 1 if right else 0
    rx = abs(k) * r
    sweep_inner = (0 if k > 0 else 1) if right else (1 if k > 0 else 0)
    s += (f'<path d="M{cx} {cy-r} A{r} {r} 0 0 {sweep_outer} {cx} {cy+r} A{rx:.1f} {r} 0 0 {sweep_inner} {cx} {cy-r} Z" fill="#f3efd9"/>')
    return s


def stars(n=14, seed=1, area=(0, 0, 320, 120)):
    s = ""
    for k in range(n):
        x = area[0] + ((k * 73 + seed * 37) % 100) / 100 * (area[2] - area[0])
        y = area[1] + ((k * 41 + seed * 59) % 100) / 100 * (area[3] - area[1])
        r = 1.2 + (k % 3) * 0.8
        s += f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r}" fill="#ffffff"/>'
    return s


def night_sky():
    return '<rect width="320" height="200" rx="18" fill="#141d36"/>'


def arrow(x1, y1, x2, y2, color=INK):
    a = math.atan2(y2 - y1, x2 - x1)
    hx1, hy1 = x2 - 12 * math.cos(a - 0.5), y2 - 12 * math.sin(a - 0.5)
    hx2, hy2 = x2 - 12 * math.cos(a + 0.5), y2 - 12 * math.sin(a + 0.5)
    return (f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{color}" stroke-width="5" stroke-linecap="round"/>'
            f'<path d="M{x2} {y2} L{hx1:.1f} {hy1:.1f} L{hx2:.1f} {hy2:.1f} Z" fill="{color}"/>')


def thermometer(x, y, level, color="#c9500c"):
    return (f'<rect x="{x-8}" y="{y}" width="16" height="90" rx="8" fill="#ffffff" stroke="{INK}" stroke-width="2"/>'
            f'<rect x="{x-4}" y="{y+90-level}" width="8" height="{level}" rx="4" fill="{color}"/>'
            f'<circle cx="{x}" cy="{y+96}" r="12" fill="{color}" stroke="{INK}" stroke-width="2"/>')


def face(cx, cy, mood):
    eyes = f'<circle cx="{cx-9}" cy="{cy-4}" r="3" fill="{INK}"/><circle cx="{cx+9}" cy="{cy-4}" r="3" fill="{INK}"/>'
    mouth = (f'<path d="M{cx-10} {cy+6} Q{cx} {cy+16} {cx+10} {cy+6}" stroke="{INK}" stroke-width="3" fill="none" stroke-linecap="round"/>'
             if mood == "happy" else f'<ellipse cx="{cx}" cy="{cy+9}" rx="7" ry="9" fill="{INK}"/>')
    return eyes + mouth


def plant(x, ground):
    return (f'<path d="M{x} {ground} C{x} {ground-40} {x} {ground-50} {x} {ground-70}" stroke="#2a7449" stroke-width="5" fill="none"/>'
            f'<path d="M{x} {ground-40} C{x-40} {ground-60} {x-50} {ground-30} {x} {ground-34} Z" fill="#4f9a55"/>'
            f'<path d="M{x} {ground-55} C{x+40} {ground-80} {x+52} {ground-45} {x} {ground-50} Z" fill="#62b06a"/>'
            f'<circle cx="{x}" cy="{ground-74}" r="8" fill="#e76f6f"/>')


ART = {
    # 에너지
    "e01-wind-friend": ("energy", hill() + cloud(110, 70, 1.3) + face(110, 64, "open") +
                        "".join(f'<path d="M{150+i*30} {60+i*8} q20 -10 40 0" stroke="#ffffff" stroke-width="5" fill="none" stroke-linecap="round"/>' for i in range(3))),
    "e02-blow-pinwheel": ("energy", hill() + turbine(200, 170, 100, 15) +
                          "".join(f'<path d="M{40+i*12} {90+i*14} q30 -12 70 0" stroke="#ffffff" stroke-width="5" fill="none" stroke-linecap="round" opacity="{1-i*0.25}"/>' for i in range(3))),
    "e03-turbine-spinning": ("energy", hill() + turbine(110, 170, 95, 0) + turbine(220, 172, 80, 40) + sun(280, 40, 16)),
    "e04-wind-direction": ("energy", hill() + '<circle cx="160" cy="95" r="58" fill="#ffffff" stroke="#1c2327" stroke-width="3"/>'
                           '<text x="160" y="52" font-size="16" text-anchor="middle" font-family="sans-serif" fill="#1c2327">북</text>'
                           + arrow(205, 120, 118, 72, "#c9500c")),
    "e05-next-hour-wind": ("energy", hill() + turbine(90, 170, 90, 10) + '<circle cx="225" cy="90" r="40" fill="#ffffff" stroke="#1c2327" stroke-width="3"/>'
                           '<line x1="225" y1="90" x2="225" y2="62" stroke="#1c2327" stroke-width="4" stroke-linecap="round"/><line x1="225" y1="90" x2="246" y2="98" stroke="#c9500c" stroke-width="4" stroke-linecap="round"/>'),
    "e06-double-wind": ("energy", hill() + turbine(80, 172, 70, 0) + turbine(230, 172, 70, 30) +
                        '<text x="80" y="40" font-size="22" text-anchor="middle" font-family="sans-serif" fill="#1c2327">×2</text>'
                        '<text x="230" y="40" font-size="22" text-anchor="middle" font-family="sans-serif" fill="#c9500c">×8</text>'),
    "e07-daylight-hours": ("energy", hill("#7aa35c") + sun(70, 120, 18) + sun(250, 120, 18, "#ff8f3d") +
                           '<path d="M70 120 Q160 10 250 120" fill="none" stroke="#c9500c" stroke-width="4" stroke-dasharray="8 8"/>' + sun(160, 52, 20)),
    "e08-cloud-solar": ("energy", sun(120, 70, 26) + cloud(170, 80, 1.4) +
                        '<g transform="translate(70 130)"><rect width="180" height="40" fill="#2f45c4" stroke="#1c2327" stroke-width="2" transform="skewX(-20)"/>'
                        '<line x1="45" y1="0" x2="45" y2="40" stroke="#9aa8ff" stroke-width="2" transform="skewX(-20)"/><line x1="90" y1="0" x2="90" y2="40" stroke="#9aa8ff" stroke-width="2" transform="skewX(-20)"/>'
                        '<line x1="135" y1="0" x2="135" y2="40" stroke="#9aa8ff" stroke-width="2" transform="skewX(-20)"/></g>'),
    # 우주
    "s01-find-iss": ("space", night_sky() + stars(20, 2) + iss(170, 80, 0.9) +
                     '<path d="M30 150 Q170 60 300 120" fill="none" stroke="#9aa8ff" stroke-width="2" stroke-dasharray="4 8"/>' + hill("#0f1a2c", 182)),
    "s02-iss-where": ("space", night_sky() + stars(12, 5) + '<circle cx="160" cy="210" r="140" fill="#2d6b89"/>'
                      '<path d="M60 150 q40 -30 80 -10 t70 -6" fill="#3d7a52"/>' + iss(170, 45, 0.6)),
    "s03-iss-speed": ("space", night_sky() + stars(10, 7) + iss(210, 90, 0.7) +
                      "".join(f'<line x1="{20+i*10}" y1="{75+i*10}" x2="{120+i*10}" y2="{75+i*10}" stroke="#9aa8ff" stroke-width="4" stroke-linecap="round" opacity="{0.9-i*0.25}"/>' for i in range(3))),
    "s04-moon-shape": ("space", night_sky() + stars(16, 3) + moon(60, 90, 22, 0.15) + moon(130, 90, 22, 0.3) + moon(200, 90, 22, 0.5) + moon(270, 90, 22, 0.8)),
    "s05-moonrise": ("space", night_sky() + stars(14, 9) + moon(220, 110, 26, 0.55) + waves(150, "#1b3d55", "#3f6d8a")),
    "s06-stars-after-sunset": ("space", '<rect width="320" height="200" rx="18" fill="#2a2f5a"/>' +
                               '<rect width="320" height="90" rx="18" fill="#141d36"/>' + stars(18, 4, (0, 0, 320, 90)) + sun(160, 175, 26, "#ff8f3d", False) + hill("#1c2327", 180)),
    "s07-why-not-fall": ("space", night_sky() + stars(10, 11) + '<circle cx="160" cy="110" r="46" fill="#2d6b89"/><path d="M130 100 q20 -14 40 -2" fill="#3d7a52"/>'
                         '<ellipse cx="160" cy="110" rx="110" ry="60" fill="none" stroke="#9aa8ff" stroke-width="2" stroke-dasharray="6 6"/>' + iss(262, 96, 0.35) + arrow(262, 120, 262, 150, "#ffb627")),
    "s08-hallasan-vs-space": ("space", night_sky() + stars(12, 6) + hallasan("#3d5946") + iss(220, 40, 0.45) +
                              '<line x1="160" y1="72" x2="220" y2="52" stroke="#ffffff" stroke-width="2" stroke-dasharray="4 4"/>'),
    # 바다 · 한라산
    "l01-hallasan-colder": ("earth", hallasan("#3d5946", True) + thermometer(48, 70, 70) + thermometer(272, 50, 25, "#2f45c4") + waves(182)),
    "l02-tide-in-out": ("earth", '<rect x="0" y="0" width="320" height="200" rx="18" fill="#d7ecf1"/>' +
                        '<path d="M0 120 Q90 110 160 130 T320 125 V200 H0 Z" fill="#e7d9b0"/>' + waves(140) + arrow(260, 100, 200, 100, "#2d6b89") + arrow(60, 100, 120, 100, "#c9500c")),
    # 바이오
    "b01-sun-hat": ("bio", sun(250, 50, 22) + hill("#7aa35c") +
                    '<circle cx="120" cy="120" r="30" fill="#f6d2b0" stroke="#1c2327" stroke-width="2"/>' + face(120, 122, "happy") +
                    '<ellipse cx="120" cy="96" rx="52" ry="10" fill="#e9c46a" stroke="#1c2327" stroke-width="2"/><path d="M92 96 Q120 56 148 96 Z" fill="#e9c46a" stroke="#1c2327" stroke-width="2"/>'),
    "b02-plant-shield": ("bio", sun(70, 50, 20) + hill("#7aa35c") + plant(190, 172) +
                         '<path d="M150 70 Q190 40 232 70" fill="none" stroke="#2a7449" stroke-width="4" stroke-dasharray="6 6"/>'),
}


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for name, (theme, body) in ART.items():
        (OUT / f"{name}.svg").write_text(frame(theme, body), encoding="utf-8")
    (OUT / "LICENSE.txt").write_text(
        "web/public/missions/*.svg — 제주 라이브랩 저장소에서 코드(api/tools/make_mission_art.py)로 직접 그린 그림입니다.\n"
        "다른 사람의 저작물을 쓰지 않았으며, CC0 1.0 (퍼블릭 도메인)으로 누구나 자유롭게 사용할 수 있습니다.\n",
        encoding="utf-8",
    )
    print(f"그림 {len(ART)}장을 만들었어요: {OUT}")


if __name__ == "__main__":
    main()
