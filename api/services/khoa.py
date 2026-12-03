"""국립해양조사원 — 조위관측소 실측·예측 조위, 실측 수온.

주소 끝의 기능 이름(GetSurveyTideLevelApiService 등)은 공공데이터포털 상세 페이지 본문에 적혀 있지 않아
페이지 소스에서 찾아 2026-12-01 실제 호출로 확인했습니다.

조위 응답의 두 값은 이름만으로 알기 어려워 실제 응답으로 가렸습니다 (tests/fixtures/khoa_tide.json).
  bscTdlvHgt: 지금 시각까지만 값이 있고 이후는 비어 있음 → 실측 조위
  tdlvHgt:    하루 24시간 모두 값이 있음                    → 예측 조위
  단위는 값의 범위(약 80~230)로 보아 cm 로 봅니다.
수온: wtem (℃)
"""

TIDE_URL = "https://apis.data.go.kr/1192136/surveyTideLevel/GetSurveyTideLevelApiService"
WATER_TEMP_URL = "https://apis.data.go.kr/1192136/surveyWaterTemp/GetSurveyWaterTempApiService"


def _items(data: dict) -> list[dict]:
    header = data.get("header") or {}
    if header.get("resultCode") != "00":
        raise ValueError(f"해양조사원 응답 오류: {header.get('resultMsg')}")
    items = ((data.get("body") or {}).get("items") or {}).get("item") or []
    if isinstance(items, dict):  # 자료가 하나면 목록이 아니라 하나로 오는 경우를 대비
        items = [items]
    return items


def parse_tide(data: dict) -> dict:
    """하루치 응답 → 가장 최근 실측 조위, 그다음 한 시간의 예측으로 본 밀물·썰물 방향, 하루 예측 목록."""
    items = _items(data)
    observed = [item for item in items if item.get("bscTdlvHgt") is not None]
    if not observed:
        raise ValueError("실측 조위가 아직 없습니다.")
    latest = observed[-1]
    trend = None
    index = items.index(latest)
    if index + 1 < len(items) and items[index].get("tdlvHgt") is not None and items[index + 1].get("tdlvHgt") is not None:
        diff = items[index + 1]["tdlvHgt"] - items[index]["tdlvHgt"]
        trend = "rising" if diff > 0 else "falling" if diff < 0 else "steady"
    return {
        "station": latest.get("obsvtrNm"),
        "tide_cm": latest["bscTdlvHgt"],
        "observed_at": latest.get("obsrvnDt"),
        "trend": trend,  # rising 밀물(물이 들어옴) · falling 썰물(물이 빠짐)
        "predicted": [{"at": item.get("obsrvnDt"), "tide_cm": item.get("tdlvHgt")} for item in items],
    }


def parse_tide_range(data: dict) -> dict:
    """하루 예측 조위(tdlvHgt) → 가장 높은 물 · 가장 낮은 물 · 차이(cm). 시간 값이 모자라면 오류(지어내지 않음)."""
    values = [item["tdlvHgt"] for item in _items(data) if item.get("tdlvHgt") is not None]
    if len(values) < 20:
        raise ValueError("하루 예측 조위가 모자랍니다.")
    return {"high_cm": max(values), "low_cm": min(values), "range_cm": round(max(values) - min(values), 1)}


def fetch_tide_range(http, key: str, code: str, date: str) -> dict:
    response = http.get(TIDE_URL, params=_params(key, code, date))
    response.raise_for_status()
    return parse_tide_range(response.json())


def parse_water_temp(data: dict) -> dict:
    items = [item for item in _items(data) if item.get("wtem") is not None]
    if not items:
        raise ValueError("수온 자료가 없습니다.")
    latest = items[-1]
    return {"water_temp": latest["wtem"], "observed_at": latest.get("obsrvnDt")}


def _params(key: str, code: str, date: str) -> dict:
    return {"serviceKey": key, "type": "json", "obsCode": code, "reqDate": date, "min": 60, "numOfRows": 30}


def fetch_tide(http, key: str, code: str, date: str) -> dict:
    response = http.get(TIDE_URL, params=_params(key, code, date))
    response.raise_for_status()
    return parse_tide(response.json())


def fetch_water_temp(http, key: str, code: str, date: str) -> dict:
    response = http.get(WATER_TEMP_URL, params=_params(key, code, date))
    response.raise_for_status()
    return parse_water_temp(response.json())
