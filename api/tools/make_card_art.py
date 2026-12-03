"""글만 있던 화면에 넣을 바람귤 그림 카드(SVG)를 코드로 그립니다. 개발할 때 한 번만 실행합니다.

실행(api 폴더):  .venv/Scripts/python tools/make_card_art.py
결과: web/public/cards/*.svg (320×200) + 같은 파일을 app/assets/images/cards/ 에 복사

그림체는 미션 20장 · 도감 12장 · 놀이터 카드와 똑같습니다(make_mission_art.py 의 바람귤 · 배경 · 소품을 그대로 씀).
그림 안에 글씨는 넣지 않습니다. 이 저장소에서 처음부터 만든 그림이라 CC0 로 둡니다.
"""

import shutil

from make_mission_art import (
    L, LT, ROOT, SCENE, arrow, binoculars, clock, cloud, compass, earth, flag, flask, fluffy, frame, iss, mascot,
    moon, mountain, notebook, pinwheel, solar_panel, sparkle, sprout_plant, star, straw_hat, sun, tewak, thermometer,
    turbine, wind_curl,
)

OUT_WEB = ROOT / "web" / "public" / "cards"
OUT_APP = ROOT / "app" / "assets" / "images" / "cards"


# ── 새 소품(같은 손그림체) ─────────────────────────
def magnifier(cx, cy, r=16, angle=35):
    return (f'<g transform="rotate({angle} {cx} {cy})"><rect x="{cx-3.5}" y="{cy+r}" width="7" height="{r*1.5:.1f}" rx="3.5" fill="#c98a4b" {LT}/>'
            f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#dff3ff" fill-opacity="0.85" {L}/>'
            f'<path d="M{cx-r*0.5:.1f} {cy-r*0.3:.1f} q{r*0.25:.1f} {-r*0.3:.1f} {r*0.55:.1f} {-r*0.35:.1f}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></g>')


def think_cloud(cx, cy):
    """생각 구름 + 글자 없이 그린 물음표."""
    return (fluffy(cx, cy, 0.75, "#ffffff")
            + f'<circle cx="{cx-40}" cy="{cy+30}" r="5" fill="#fff" {LT}/><circle cx="{cx-50}" cy="{cy+42}" r="3" fill="#fff" {LT}/>'
            + f'<path d="M{cx-7} {cy-8} q0 -10 8 -10 q8 0 8 8 q0 6 -8 9 v4" fill="none" stroke="#ff9a3d" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>'
            + f'<circle cx="{cx+1}" cy="{cy+10}" r="2.8" fill="#ff9a3d"/>')


def tag(cx, cy, color="#ffd66b", angle=-10):
    """이름표(글자 없음): 동그란 구멍과 끈."""
    return (f'<g transform="rotate({angle} {cx} {cy})"><path d="M{cx-34} {cy-16} h56 l14 16 l-14 16 h-56 q-6 0 -6 -6 v-20 q0 -6 6 -6 Z" fill="{color}" {L}/>'
            f'<circle cx="{cx+20}" cy="{cy}" r="4" fill="#fff" {LT}/><path d="M{cx-22} {cy-4} h28 M{cx-22} {cy+6} h18" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/></g>'
            f'<path d="M{cx+20} {cy-4} q20 -30 6 -46" fill="none" stroke="#ff8a7a" stroke-width="2.4" stroke-linecap="round"/>')


def chart_paper(cx, cy):
    """막대그래프 종이(숫자 없음)."""
    bars = "".join(f'<rect x="{cx - 26 + 14*k}" y="{cy + 18 - h}" width="9" height="{h}" rx="2" fill="{c}" {LT}/>'
                   for k, (h, c) in enumerate([(14, "#8fb4ff"), (26, "#9ed86f"), (20, "#ffd66b"), (34, "#ff9e9e")]))
    return (f'<rect x="{cx-38}" y="{cy-30}" width="76" height="60" rx="8" fill="#ffffff" {L}/>'
            f'<path d="M{cx-30} {cy-20} v38 h60" fill="none" stroke="#c9b9a8" stroke-width="2" stroke-linecap="round"/>{bars}'
            f'<path d="M{cx-22} {cy+2} L{cx-8} {cy-10} L{cx+6} {cy-4} L{cx+22} {cy-20}" fill="none" stroke="#ff7a6b" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 5"/>')


def worksheet(cx, cy, angle=6):
    """학습지 종이: 줄 · 그림 칸 · 체크 칸(글자 없음)."""
    return (f'<g transform="rotate({angle} {cx} {cy})"><rect x="{cx-34}" y="{cy-44}" width="68" height="88" rx="6" fill="#ffffff" {L}/>'
            f'<rect x="{cx-24}" y="{cy-34}" width="48" height="26" rx="4" fill="#dff3ff" {LT}/>'
            + f'<circle cx="{cx+12}" cy="{cy-24}" r="6" fill="#ffe27a" {LT}/><path d="M{cx-20} {cy-10} q12 -14 22 -4 q8 -8 18 4 Z" fill="#a6d98a" {LT}/>'
            + "".join(f'<rect x="{cx-24}" y="{cy + 2 + 11*k}" width="8" height="8" rx="2" fill="#fff" {LT}/><line x1="{cx-10}" y1="{cy + 6 + 11*k}" x2="{cx+24}" y2="{cy + 6 + 11*k}" stroke="#c9d6e8" stroke-width="2.4" stroke-linecap="round"/>' for k in range(3))
            + f'<path d="M{cx-23} {cy+6} l3 3 l5 -6" fill="none" stroke="#5fa85a" stroke-width="2.2" stroke-linecap="round"/></g>')


def big_screen(cx, cy):
    """교실 큰 화면 + 3D 섬(글자 없음)."""
    return (f'<rect x="{cx-58}" y="{cy-40}" width="116" height="74" rx="8" fill="#2e3a6e" {L}/>'
            f'<rect x="{cx-50}" y="{cy-32}" width="100" height="58" rx="5" fill="#cfeeff"/>'
            f'<path d="M{cx-36} {cy+14} q14 -26 36 -28 q24 2 38 28 Z" fill="#a6d98a" {LT}/><ellipse cx="{cx}" cy="{cy-12}" rx="7" ry="2.4" fill="#7fb6d6" {LT}/>'
            f'<path d="M{cx-50} {cy+18} h100 v8 h-100 Z" fill="#7fd3e6"/>'
            f'<path d="M{cx-10} {cy+34} l-8 18 M{cx+10} {cy+34} l8 18 M{cx-22} {cy+52} h44" {L}/>')


def kids_row(x, y):
    """작은 아이들 뒷모습(얼굴 없음): 반 친구들이 함께 보는 느낌."""
    out = ""
    for k, c in enumerate(["#ffb3b3", "#8fb4ff", "#9ed86f", "#ffd66b"]):
        cx = x + k * 30
        out += f'<path d="M{cx-12} {y+24} q0 -20 12 -20 q12 0 12 20 Z" fill="{c}" {LT}/><circle cx="{cx}" cy="{y-4}" r="10" fill="#5b4636" {LT}/>'
    return out


def backpack(cx, cy):
    return (f'<rect x="{cx-22}" y="{cy-26}" width="44" height="52" rx="14" fill="#ff9e7a" {L}/>'
            f'<rect x="{cx-14}" y="{cy+2}" width="28" height="18" rx="6" fill="#ffc2a8" {LT}/>'
            f'<path d="M{cx-12} {cy-26} q12 -16 24 0" fill="none" {L}/><circle cx="{cx}" cy="{cy+10}" r="2.6" fill="#ffd66b" {LT}/>')


def calendar(cx, cy):
    """달력(숫자 없이 동그라미 날짜, 체험 날에 별)."""
    dots = "".join(f'<circle cx="{cx - 24 + 12*(k % 5)}" cy="{cy - 4 + 12*(k // 5)}" r="3" fill="#e9dfd2"/>' for k in range(14))
    return (f'<rect x="{cx-36}" y="{cy-30}" width="72" height="62" rx="8" fill="#ffffff" {L}/>'
            f'<path d="M{cx-36} {cy-14} v-8 q0 -8 8 -8 h56 q8 0 8 8 v8 Z" fill="#ff8a7a" {LT}/>'
            f'<path d="M{cx-18} {cy-36} v10 M{cx+18} {cy-36} v10" {L}/>{dots}' + star(cx + 24, cy + 20, 7))


def family(x, ground):
    """어른 · 아이 실루엣(얼굴 없음)."""
    return (f'<path d="M{x-14} {ground} q0 -40 14 -40 q14 0 14 40 Z" fill="#8fb4ff" {LT}/><circle cx="{x}" cy="{ground-50}" r="11" fill="#5b4636" {LT}/>'
            f'<path d="M{x+16} {ground} q0 -24 10 -24 q10 0 10 24 Z" fill="#ffb3b3" {LT}/><circle cx="{x+26}" cy="{ground-31}" r="8" fill="#5b4636" {LT}/>'
            f'<path d="M{x+12} {ground-26} q4 -4 8 0" fill="none" {LT}/>')


def raindrops(x, y):
    return "".join(f'<path d="M{x + dx} {y + dy} q-4 7 0 9 q4 -2 0 -9 Z" fill="#8fd3ff" {LT}/>' for dx, dy in [(0, 0), (16, 10), (32, -2), (8, 22), (26, 26)])


# ── 카드 목록: 이름 → (테마, 장면, 그림) ─────────────
CARDS = {
    # 배움 4단계(미션 · 도감 · 학습지의 '예측 → 관찰 → 놀람 → 이름 붙이기')
    "step-predict": ("energy", "day", think_cloud(236, 66) + mascot(40, 56, 122, "think")),
    "step-observe": ("earth", "day", mountain(170, 172, 130, 80) + binoculars(150, 104) + mascot(30, 56, 122, "hi")),
    "step-wow": ("space", "day", "".join(sparkle(x, y, s, c) for x, y, s, c in [(220, 60, 10, "#ffd66b"), (268, 96, 7, "#ff9e9e"), (196, 118, 6, "#8fa2ff"), (284, 46, 6, "#9ed86f")])
                 + star(240, 130, 12) + mascot(36, 52, 126, "wow")),
    "step-name": ("bio", "day", tag(236, 104) + mascot(34, 56, 122, "hi")),
    # 미래 연구소 세 곳
    "lab-energy": ("energy", "day", sun(270, 40, 14) + turbine(232, 168, 92, 20) + solar_panel(176, 120) + mascot(18, 60, 112, "hi")),
    "lab-space": ("night", "night", iss(240, 52, 1.0) + moon(290, 120, 16) + "".join(star(x, y, 5) for x, y in [(170, 30), (200, 96), (300, 30)])
                  + mascot(30, 60, 118, "wow")),
    "lab-bio": ("bio", "day", sun(272, 42, 14) + sprout_plant(236, 170) + flask(176, 128) + mascot(14, 62, 108, "think")),
    # 데이터 일기 · 나의 탐구 노트
    "diary-sky": ("earth", "day", sun(262, 44, 16) + cloud(222, 80, 0.9) + mascot(36, 56, 122, "hi")),
    "diary-wind": ("energy", "day", wind_curl(150, 70, 0.9) + pinwheel(240, 86, 26, 70) + mascot(26, 56, 118, "wow")),
    "diary-predict": ("space", "day", clock(222, 74, 26, 9, 0) + compass(274, 132, 30, 60) + mascot(26, 58, 118, "think")),
    "diary-graph": ("bio", "day", chart_paper(238, 104) + mascot(30, 56, 120, "wow")),
    "diary-empty": ("night", "night", moon(250, 62, 24) + notebook(242, 140) + mascot(40, 64, 116, "think")),
    # 선생님 · 어른 영역
    "teacher-worksheet": ("earth", "day", worksheet(236, 104) + mascot(30, 56, 120, "hi")),
    "teacher-bigscreen": ("space", "day", big_screen(214, 92) + kids_row(170, 170) + mascot(10, 80, 92, "hi")),
    "teacher-class": ("bio", "day", kids_row(150, 160) + notebook(260, 82) + mascot(20, 54, 112, "wow")),
    # 체험 준비 도우미 · 가족과 함께
    "trip-ready": ("energy", "day", backpack(226, 128) + calendar(272, 70) + mascot(20, 58, 118, "hi")),
    "trip-weather": ("earth", "day", cloud(246, 54, 0.9) + raindrops(226, 86) + sun(292, 36, 11) + thermometer(286, 100, 0.5) + mascot(26, 58, 118, "think")),
    "family-together": ("bio", "day", family(232, 172) + sparkle(280, 70, 7, "#ffd66b") + mascot(24, 60, 116, "hi")),
    # 놀이 · 도전 · 기다리기 · 오류
    "play-sea": ("earth", "sea", tewak(250, 130) + arrow(170, 150, 222, 150, "#8fd3ff") + mascot(40, 50, 116, "wow")),
    "challenge-flag": ("energy", "day", flag(246, 170) + sparkle(284, 70, 7, "#ffd66b") + mascot(40, 56, 120, "wow")),
    "loading": ("space", "day", earth(236, 104, 40) + '<ellipse cx="236" cy="104" rx="66" ry="24" fill="none" stroke="#3b2b24" stroke-width="2.2" stroke-dasharray="4 7"/>'
                + mascot(30, 58, 116, "think")),
    "no-data": ("earth", "day", magnifier(236, 96) + cloud(270, 54, 0.6) + mascot(30, 58, 118, "think")),
}


def main():
    OUT_WEB.mkdir(parents=True, exist_ok=True)
    OUT_APP.mkdir(parents=True, exist_ok=True)
    for name, (theme, kind, art) in CARDS.items():
        key = f"card-{name}"
        SCENE[key] = kind
        (OUT_WEB / f"{name}.svg").write_text(frame(theme if kind != "night" else "night", art, None, key), encoding="utf-8")
        shutil.copy(OUT_WEB / f"{name}.svg", OUT_APP / f"{name}.svg")
    print(f"카드 {len(CARDS)}장 저장: {OUT_WEB} (앱에도 복사)")


if __name__ == "__main__":
    main()
