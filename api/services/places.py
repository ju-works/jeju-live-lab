"""수직 사다리에서 쓰는 장소들. 위도·경도와 그 자리의 기상청 격자, 해양 관측소 코드.

격자 번호는 손으로 적지 않고 services/grid.py 의 변환식으로 계산합니다.
해양 관측소 코드는 2026-12-01 실제 호출로 응답의 관측소 이름을 보고 확인했습니다.
  DT_0004 제주 · DT_0010 서귀포 · DT_0022 성산포 · DT_0023 모슬포
"""

from services.grid import to_grid

# 사다리의 땅 쪽 두 층. 한라산은 정상 부근 좌표가 속한 5km 칸의 값입니다(정상 한 점의 값이 아님).
COAST = {"name": "제주시", "lat": 33.4996, "lon": 126.5312}
HALLASAN = {"name": "한라산 정상 부근", "lat": 33.3617, "lon": 126.5292, "height_m": 1947}

COAST_GRID = to_grid(COAST["lat"], COAST["lon"])
HALLASAN_GRID = to_grid(HALLASAN["lat"], HALLASAN["lon"])

# 바다 층에 쓰는 해양 관측소
SEA_STATION = {"code": "DT_0004", "name": "제주"}

# 바다 수온 비교(북쪽 ↔ 남쪽). 위도·경도는 3D 지도에 점을 찍는 용도의 대략 위치(항구 근처)입니다.
SEA_TEMP_STATIONS = [
    {"code": "DT_0004", "name": "제주", "side": "north", "lat": 33.527, "lon": 126.543},
    {"code": "DT_0022", "name": "성산포", "side": "north", "lat": 33.474, "lon": 126.928},
    {"code": "DT_0010", "name": "서귀포", "side": "south", "lat": 33.240, "lon": 126.562},
    {"code": "DT_0023", "name": "모슬포", "side": "south", "lat": 33.214, "lon": 126.251},
]

# 한국천문연구원 출몰시각 API 의 지역 이름
KASI_LOCATION = "제주"
