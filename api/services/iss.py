"""국제우주정거장(ISS) 실시간 위치 — Where the ISS at (무료, 키 없음).

응답 모양은 2026-12-01 실제 호출로 확인했습니다 (tests/fixtures/iss.json).
  latitude · longitude · altitude(km) · velocity(km/h) · visibility(daylight / eclipsed) · timestamp
"""

from datetime import datetime, timezone

URL = "https://api.wheretheiss.at/v1/satellites/25544"  # 25544 는 ISS 의 위성 번호(NORAD ID)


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
