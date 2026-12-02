"""3D 제주 땅 그림(위성 사진) 만들기 — web/public/terrain/jeju_sat.jpg

- 자료: Sentinel-2 cloudless 2024 (EOX IT Services GmbH, https://s2maps.eu), 구름을 지운 위성 사진 타일
  라이선스: CC BY-NC-SA 4.0 (비상업 · 출처 표기 · 같은 조건으로 나눔) — 2026-12-02 기준, 쓰기 전에 s2maps.eu 에서 다시 확인
  출처 문구: "Sentinel-2 cloudless - https://s2maps.eu by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2024)"
- 타일(웹 메르카토르, 줌 12)을 받아 붙인 뒤, 3D 모델과 같은 경위도 네모(lib/jejuModel.ts BOUNDS)에 맞게 다시 뽑습니다.

실행: cd api → .venv/bin/python tools/make_satellite.py   (Pillow 필요: pip install pillow)
"""

import math
import urllib.request
from pathlib import Path

from PIL import Image

W, E, S, N = 126.08, 127.02, 33.10, 33.62  # web/src/lib/jejuModel.ts BOUNDS 와 같아야 함
ZOOM = 12
LAYER = "s2cloudless-2024_3857"
URL = "https://tiles.maps.eox.at/wmts/1.0.0/{layer}/default/g/{z}/{y}/{x}.jpg"
ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "data" / "sat_tiles"
OUT = ROOT.parent / "web" / "public" / "terrain" / "jeju_sat.jpg"
OUT_WIDTH = 2048


def tile_x(lon: float) -> float:
    return (lon + 180) / 360 * 2**ZOOM


def tile_y(lat: float) -> float:
    r = math.radians(lat)
    return (1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * 2**ZOOM


def main():
    CACHE.mkdir(parents=True, exist_ok=True)
    x0, x1 = int(tile_x(W)), int(tile_x(E))
    y0, y1 = int(tile_y(N)), int(tile_y(S))
    mosaic = Image.new("RGB", ((x1 - x0 + 1) * 256, (y1 - y0 + 1) * 256))
    for x in range(x0, x1 + 1):
        for y in range(y0, y1 + 1):
            path = CACHE / f"{ZOOM}_{x}_{y}.jpg"
            if not path.exists():
                urllib.request.urlretrieve(URL.format(layer=LAYER, z=ZOOM, x=x, y=y), path)
            mosaic.paste(Image.open(path), ((x - x0) * 256, (y - y0) * 256))

    # 모델과 같은 비율(실제 거리)로, 경위도 같은 간격으로 다시 뽑습니다.
    height = int(OUT_WIDTH * ((N - S) * 110.9) / ((E - W) * 111.32 * math.cos(math.radians((S + N) / 2))))
    out = Image.new("RGB", (OUT_WIDTH, height))
    src, dst = mosaic.load(), out.load()
    for j in range(height):
        py = (tile_y(N - (j + 0.5) / height * (N - S)) - y0) * 256
        for i in range(OUT_WIDTH):
            px = (tile_x(W + (i + 0.5) / OUT_WIDTH * (E - W)) - x0) * 256
            dst[i, j] = src[min(int(px), mosaic.width - 1), min(int(py), mosaic.height - 1)]
    out.save(OUT, quality=88)
    print("저장:", OUT, out.size)


if __name__ == "__main__":
    main()
