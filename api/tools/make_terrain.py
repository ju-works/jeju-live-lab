"""제주도의 실제 높이 자료로 고해상도 지형 파일을 만듭니다 — 웹 3D 제주의 재료입니다. (개발할 때 한 번만)

실행(api 폴더):  .venv/Scripts/python tools/make_terrain.py
결과: web/public/terrain/jeju_height.bin  (격자 한 칸 = 높이 미터, 16비트 정수, 첫 줄이 북쪽)
      web/public/terrain/jeju_height.json (격자 크기와 범위)

자료: AWS Terrain Tiles (키 필요 없음, 출처 표기 필요). 바다는 바닷속 깊이(음수)까지 들어 있습니다.
     높이(m) = 빨강 × 256 + 초록 + 파랑 ÷ 256 − 32768   (수업 자료 tools/make_jeju_heightmap.py 와 같은 방법)
수업 자료는 180 × 112 칸(판타지 모델용)이었고, 여기서는 훨씬 촘촘하게 640 칸으로 만듭니다.
필요한 것: Pillow (pip install pillow)
"""

import io
import json
import math
import struct
import urllib.request
from pathlib import Path

from PIL import Image

OUT_DIR = Path(__file__).resolve().parents[2] / "web" / "public" / "terrain"
# 제주도를 담는 네모(우도 · 마라도 포함). 웹의 web/src/lib/jejuModel.ts 의 BOUNDS 와 같아야 합니다.
WEST, EAST, SOUTH, NORTH = 126.08, 127.02, 33.10, 33.62
COLS = 640
MID = math.radians((SOUTH + NORTH) / 2)
ROWS = round(COLS * ((NORTH - SOUTH) * 110.9) / ((EAST - WEST) * 111.32 * math.cos(MID)))  # 실제 비율
ZOOM = 12  # 한 칸 약 30m
TILE = 256
URL = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"
FLOOR = -200  # 이보다 깊은 바다는 -200m 로 자릅니다(화면에서는 어차피 물에 가려짐)


def lng_to_px(lng: float) -> float:
    return (lng + 180) / 360 * (2**ZOOM) * TILE


def lat_to_px(lat: float) -> float:
    rad = math.radians(lat)
    return (1 - math.log(math.tan(rad) + 1 / math.cos(rad)) / math.pi) / 2 * (2**ZOOM) * TILE


def main() -> None:
    x0, x1 = int(lng_to_px(WEST) // TILE), int(lng_to_px(EAST) // TILE)
    y0, y1 = int(lat_to_px(NORTH) // TILE), int(lat_to_px(SOUTH) // TILE)
    sheet = Image.new("RGB", ((x1 - x0 + 1) * TILE, (y1 - y0 + 1) * TILE))
    total = (x1 - x0 + 1) * (y1 - y0 + 1)
    done = 0
    for x in range(x0, x1 + 1):
        for y in range(y0, y1 + 1):
            with urllib.request.urlopen(URL.format(z=ZOOM, x=x, y=y), timeout=30) as res:
                sheet.paste(Image.open(io.BytesIO(res.read())).convert("RGB"), ((x - x0) * TILE, (y - y0) * TILE))
            done += 1
            print(f"\r타일 받는 중 {done}/{total}", end="")
    print()

    pixels = sheet.load()

    def height_at(px: float, py: float) -> float:
        """두 칸 사이는 가까운 네 칸을 섞어(쌍선형 보간) 부드럽게 읽습니다."""
        px = min(max(px, 0), sheet.width - 1.001)
        py = min(max(py, 0), sheet.height - 1.001)
        ix, iy = int(px), int(py)
        fx, fy = px - ix, py - iy

        def h(cx: int, cy: int) -> float:
            r, g, b = pixels[cx, cy]
            return r * 256 + g + b / 256 - 32768

        top = h(ix, iy) * (1 - fx) + h(ix + 1, iy) * fx
        bottom = h(ix, iy + 1) * (1 - fx) + h(ix + 1, iy + 1) * fx
        return top * (1 - fy) + bottom * fy

    values = []
    for r in range(ROWS):
        lat = NORTH - (NORTH - SOUTH) * r / (ROWS - 1)  # 첫 줄이 북쪽
        py = lat_to_px(lat) - y0 * TILE
        for c in range(COLS):
            lng = WEST + (EAST - WEST) * c / (COLS - 1)
            value = height_at(lng_to_px(lng) - x0 * TILE, py)
            values.append(max(FLOOR, min(32767, round(value))))

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    (OUT_DIR / "jeju_height.bin").write_bytes(struct.pack(f"<{len(values)}h", *values))
    meta = {"west": WEST, "east": EAST, "south": SOUTH, "north": NORTH, "cols": COLS, "rows": ROWS,
            "source": "AWS Terrain Tiles (terrarium), zoom 12"}
    (OUT_DIR / "jeju_height.json").write_text(json.dumps(meta, ensure_ascii=False), encoding="utf-8")
    print(f"만들었어요: {COLS} × {ROWS} 칸 · 가장 높은 곳 {max(values)}m · 땅 {sum(v > 0 for v in values)}칸")


if __name__ == "__main__":
    main()
