"""기상청 API허브 관측값 — 신청한 AWS·ASOS·자외선·특보 항목만 사용합니다."""

from datetime import datetime, timedelta

import httpx

BASE = "https://apihub.kma.go.kr/api/typ01/url/"
AWS_URL = "https://apihub.kma.go.kr/api/typ01/cgi-bin/url/nph-aws2_min"
HUB_TIMEOUT = 45


def _json(http, url: str, params: dict, timeout: int = HUB_TIMEOUT):
    request = {"params": params, "headers": {"Connection": "close"}}
    request["timeout"] = timeout
    try:
        response = http.get(url, **request)
    except httpx.ReadTimeout:
        # API허브가 간헐적으로 늦을 때 한 번만 다시 묻습니다. 네 종류는 동시에 실행됩니다.
        response = http.get(url, **request)
    response.raise_for_status()
    return response.json()


def _number(value, minimum: float = 0) -> float | None:
    try:
        number = float(value)
    except (TypeError, ValueError):
        return None
    return number if number >= minimum else None


def _time(value) -> str:
    raw = str(value or "")
    return f"{raw[:4]}-{raw[4:6]}-{raw[6:8]} {raw[8:10]}:{raw[10:12]}" if len(raw) == 12 and raw.isdigit() else ""


def fetch_asos_history(http, key: str, day: str, station: int = 184) -> list[dict]:
    """제주 ASOS 시간 관측. kma_sfctm3는 날짜 단위 범위만 조회하고 값이 없는 칸은 null로 둡니다."""
    rows = _json(http, BASE + "kma_sfctm3.php", {
        "stn": station, "tm1": f"{day}0000", "tm2": f"{day}2359", "disp": 1, "help": 0, "authKey": key,
    })
    if not isinstance(rows, list):
        return []
    def value(row, *keys):
        for name in keys:
            if name in row:
                return _number(row.get(name), -50 if name == "TA" else 0)
        return None
    result = []
    for row in rows:
        tm = _time(row.get("TM") or row.get("YYMMDDHHMI"))
        if not tm:
            continue
        result.append({
            "observed_at": tm,
            "temp": value(row, "TA"), "wind_dir": value(row, "WD", "VEC"),
            "wind": value(row, "WS", "WS10"), "humidity": value(row, "HM", "REH"),
            "rain": value(row, "RN", "RN_DAY", "RN_HR1"),
            "solar": value(row, "SI"), "cloud": value(row, "CA_TOT", "CA"),
            "source": "기상청 ASOS 과거 관측",
        })
    return result


def fetch_mountain_aws(http, key: str) -> dict | None:
    """윗세오름 AWS 871 지점의 실제 관측. 한라산 정상값으로 표시하지 않습니다."""
    data = _json(http, AWS_URL, {"stn": 871, "disp": 3, "help": 0, "authKey": key})
    rows = data.get("data", []) if isinstance(data, dict) else []
    row = next((item for item in rows if str(item.get("STN")) == "871"), None)
    if not row:
        return None
    return {
        "place": "윗세오름", "temp": _number(row.get("TA"), -50),
        "wind": _number(row.get("WS10")), "observed_at": _time(row.get("YYMMDDHHMI")),
        "source": "기상청 AWS",
    }


def fetch_jeju_solar(http, key: str, now: datetime) -> dict | None:
    """제주 ASOS 184 지점의 최근 시간 일사량(MJ/㎡)."""
    tm = (now - timedelta(hours=1)).strftime("%Y%m%d%H00")
    rows = _json(http, BASE + "kma_sfctm2.php", {"stn": 184, "tm": tm, "disp": 1, "authKey": key})
    row = next((item for item in rows if str(item.get("STN_ID")) == "184"), None) if isinstance(rows, list) else None
    if not row:
        return None
    return {
        "place": "제주", "mj_m2": _number(row.get("SI")),
        "observed_at": _time(row.get("TM")), "source": "기상청 ASOS",
    }


def fetch_gosan_uv(http, key: str, now: datetime) -> dict | None:
    """고산센터 자외선 관측 지점 13의 자외선지수."""
    tm = (now - timedelta(hours=1)).strftime("%Y%m%d%H00")
    rows = _json(http, BASE + "kma_sfctm_uv.php", {"stn": 13, "tm": tm, "disp": 1, "authKey": key})
    row = next((item for item in rows if str(item.get("STN_ID")) == "13"), None) if isinstance(rows, list) else None
    if not row:
        return None
    return {
        "place": "고산", "index": _number(row.get("UV_B")),
        "observed_at": _time(row.get("TM")), "source": "기상청 자외선 관측",
    }


def fetch_jeju_warnings(http, key: str) -> list[dict]:
    """기상청 발표 현황 중 제주 이름이 들어간 항목만 전달합니다(예비특보 포함)."""
    rows = _json(http, BASE + "wrn_now_data.php", {"fe": "f", "disp": 1, "authKey": key})
    if not isinstance(rows, list):
        raise ValueError("기상특보 응답 형식이 다릅니다")
    return [
        {
            "place": str(row.get("REG_KO") or "").strip(),
            "kind": str(row.get("WRN") or "").strip(),
            "level": str(row.get("LVL") or "").strip(),
            "issued_at": _time(row.get("TM_FC")),
        }
        for row in rows
        if "제주" in str(row.get("REG_KO") or "") or "제주" in str(row.get("REG_UP_KO") or "")
    ]
