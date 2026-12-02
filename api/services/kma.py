"""기상청 단기예보 조회서비스 — 초단기실황(지금 관측값).

응답 모양은 2026-12-01 실제 호출로 확인했습니다 (tests/fixtures/kma_ultra_hallasan.json).
  category: T1H 기온(℃) · WSD 풍속(m/s) · VEC 풍향(도) · REH 습도(%) · RN1 1시간 강수량(mm) · PTY 강수 형태
"""

from datetime import datetime, timedelta

URL = "https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getUltraSrtNcst"

# 기상청 강수 형태 코드 → 한글
PTY_LABEL = {0: "없음", 1: "비", 2: "비/눈", 3: "눈", 5: "빗방울", 6: "빗방울눈날림", 7: "눈날림"}


def base_time(now: datetime) -> tuple[str, str]:
    """물어볼 발표 시각. 매시 정시 자료가 40분쯤 뒤에 나오므로, 45분 전이면 한 시간 전 정시를 씁니다."""
    at = now if now.minute >= 45 else now - timedelta(hours=1)
    return at.strftime("%Y%m%d"), at.strftime("%H00")


def _number(text) -> float | None:
    try:
        return float(text)
    except (TypeError, ValueError):
        return None


def parse_ultra(data: dict) -> dict:
    """응답 JSON → {temp, wind, wind_dir, humidity, rain_1h, pty, pty_label, observed_at}"""
    header = data["response"]["header"]
    if header.get("resultCode") != "00":
        raise ValueError(f"기상청 응답 오류: {header.get('resultMsg')}")
    items = data["response"]["body"]["items"]["item"]
    values = {item["category"]: item["obsrValue"] for item in items}
    first = items[0]
    pty = _number(values.get("PTY"))
    return {
        "temp": _number(values.get("T1H")),
        "wind": _number(values.get("WSD")),
        "wind_dir": _number(values.get("VEC")),
        "humidity": _number(values.get("REH")),
        "rain_1h": _number(values.get("RN1")),
        "pty": int(pty) if pty is not None else None,
        "pty_label": PTY_LABEL.get(int(pty)) if pty is not None else None,
        "observed_at": f"{first['baseDate'][:4]}-{first['baseDate'][4:6]}-{first['baseDate'][6:]} "
                       f"{first['baseTime'][:2]}:{first['baseTime'][2:]}",
    }


FCST_URL = "https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getUltraSrtFcst"

# 하늘 상태 코드(SKY). 2026-12-01 실제 응답에서 1 과 3 을 확인했고, 4 는 기상청 코드표의 흐림입니다.
SKY_LABEL = {1: "맑음", 3: "구름많음", 4: "흐림"}


def fcst_base_time(now: datetime) -> tuple[str, str]:
    """초단기예보 발표 시각. 매시 30분에 만들어 45분쯤 나오므로, 45분 전이면 한 시간 전 30분을 씁니다."""
    at = now if now.minute >= 45 else now - timedelta(hours=1)
    return at.strftime("%Y%m%d"), at.strftime("%H30")


def parse_ultra_fcst(data: dict, now: datetime) -> dict:
    """초단기예보 → 지금 시각에 가장 가까운 하늘 상태와 앞으로 몇 시간의 하늘.

    응답 모양은 2026-12-01 실제 호출로 확인했습니다 (tests/fixtures/kma_ultra_fcst_coast.json).
    """
    header = data["response"]["header"]
    if header.get("resultCode") != "00":
        raise ValueError(f"기상청 응답 오류: {header.get('resultMsg')}")
    items = data["response"]["body"]["items"]["item"]
    sky = sorted(
        ((item["fcstDate"] + item["fcstTime"], int(item["fcstValue"])) for item in items if item["category"] == "SKY"),
    )
    if not sky:
        raise ValueError("하늘 상태 예보가 없습니다.")
    this_hour = now.strftime("%Y%m%d%H00")
    upcoming = [entry for entry in sky if entry[0] >= this_hour] or sky[-1:]
    code = upcoming[0][1]
    # 같은 시각의 풍속(WSD, m/s) · 풍향(VEC, 도). 3D 제주 "시간 이동"에서 풍차와 구름을 움직일 때 씁니다.
    by_time: dict[str, dict] = {}
    for item in items:
        if item["category"] in ("WSD", "VEC"):
            by_time.setdefault(item["fcstDate"] + item["fcstTime"], {})[item["category"]] = _number(item["fcstValue"])
    return {
        "sky_code": code,
        "sky_label": SKY_LABEL.get(code),
        "sky_next": [
            {
                "time": f"{at[8:10]}:{at[10:12]}",
                "sky_code": value,
                "sky_label": SKY_LABEL.get(value),
                "wind": by_time.get(at, {}).get("WSD"),
                "wind_dir": by_time.get(at, {}).get("VEC"),
            }
            for at, value in upcoming
        ],
    }


def fetch_ultra_fcst(http, key: str, grid: tuple[int, int], now: datetime) -> dict:
    date, time = fcst_base_time(now)
    params = {"serviceKey": key, "pageNo": 1, "numOfRows": 60, "dataType": "JSON",
              "base_date": date, "base_time": time, "nx": grid[0], "ny": grid[1]}
    response = http.get(FCST_URL, params=params)
    response.raise_for_status()
    return parse_ultra_fcst(response.json(), now)


def fetch_ultra(http, key: str, grid: tuple[int, int], now: datetime) -> dict:
    date, time = base_time(now)
    params = {"serviceKey": key, "pageNo": 1, "numOfRows": 20, "dataType": "JSON",
              "base_date": date, "base_time": time, "nx": grid[0], "ny": grid[1]}
    response = http.get(URL, params=params)
    response.raise_for_status()
    return parse_ultra(response.json())
