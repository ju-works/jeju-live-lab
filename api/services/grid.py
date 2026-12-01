"""위도·경도 → 기상청 단기예보 격자 번호(nx, ny).

기상청 단기예보는 한반도를 5km 칸(격자)으로 나눠 칸 번호(nx, ny)로 묻습니다.
이 변환식(람베르트 정각원추도법)과 상수는 기상청 단기예보 활용가이드에 실린 값입니다.
"""

import math

RE = 6371.00877   # 지구 반지름 (km)
GRID = 5.0        # 격자 간격 (km)
SLAT1 = 30.0      # 표준 위도 1
SLAT2 = 60.0      # 표준 위도 2
OLON = 126.0      # 기준점 경도
OLAT = 38.0       # 기준점 위도
XO = 43           # 기준점 X 좌표 (격자)
YO = 136          # 기준점 Y 좌표 (격자)


def to_grid(lat: float, lon: float) -> tuple[int, int]:
    """위도·경도를 격자 번호 (nx, ny) 로 바꿉니다."""
    degrad = math.pi / 180.0
    re = RE / GRID
    slat1, slat2 = SLAT1 * degrad, SLAT2 * degrad
    olon, olat = OLON * degrad, OLAT * degrad

    sn = math.tan(math.pi * 0.25 + slat2 * 0.5) / math.tan(math.pi * 0.25 + slat1 * 0.5)
    sn = math.log(math.cos(slat1) / math.cos(slat2)) / math.log(sn)
    sf = math.tan(math.pi * 0.25 + slat1 * 0.5)
    sf = math.pow(sf, sn) * math.cos(slat1) / sn
    ro = math.tan(math.pi * 0.25 + olat * 0.5)
    ro = re * sf / math.pow(ro, sn)

    ra = math.tan(math.pi * 0.25 + lat * degrad * 0.5)
    ra = re * sf / math.pow(ra, sn)
    theta = lon * degrad - olon
    if theta > math.pi:
        theta -= 2.0 * math.pi
    if theta < -math.pi:
        theta += 2.0 * math.pi
    theta *= sn

    nx = math.floor(ra * math.sin(theta) + XO + 0.5)
    ny = math.floor(ro - ra * math.cos(theta) + YO + 0.5)
    return nx, ny
