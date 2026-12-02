"""국제우주정거장(ISS) 실시간 위치 — Where the ISS at (무료, 키 없음).

응답 모양은 2026-12-01 실제 호출로 확인했습니다 (tests/fixtures/iss.json).
  latitude · longitude · altitude(km) · velocity(km/h) · visibility(daylight / eclipsed) · timestamp
"""

from datetime import datetime, timezone

URL = "https://api.wheretheiss.at/v1/satellites/25544"  # 25544 는 ISS 의 위성 번호(NORAD ID)
TLE_URL = URL + "/tles"  # 궤도 요소(TLE, 두 줄짜리 궤도 숫자). 웹이 이걸로 "오늘 밤 지나가는 시각"을 계산합니다.


def parse_iss(data: dict) -> dict:
    return {
        "lat": data["latitude"],
        "lon": data["longitude"],
        "altitude_km": data["altitude"],
        "velocity_kmh": data["velocity"],
        # daylight: 우주정거장이 햇빛을 받는 중 / eclipsed: 지구 그림자 속
        "sunlit": data.get("visibility") == "daylight",
        "observed_at": datetime.fromtimestamp(data["timestamp"], tz=timezone.utc).isoformat(),
    }


def fetch_iss(http) -> dict:
    response = http.get(URL)
    response.raise_for_status()
    return parse_iss(response.json())


def parse_tle(data: dict) -> dict:
    """궤도 요소. 응답 모양은 2026-12-01 실제 호출로 확인했습니다 (tests/fixtures/iss_tle.json)."""
    line1, line2 = data["line1"], data["line2"]
    if not (line1.startswith("1 25544") and line2.startswith("2 25544")):
        raise ValueError("ISS 궤도 요소가 아닙니다.")
    return {
        "name": data.get("header", "ISS"),
        "line1": line1,
        "line2": line2,
        "epoch": datetime.fromtimestamp(data["tle_timestamp"], tz=timezone.utc).isoformat(),
        "source": "Where the ISS at (궤도 요소 TLE)",
    }


def fetch_tle(http) -> dict:
    response = http.get(TLE_URL)
    response.raise_for_status()
    return parse_tle(response.json())
