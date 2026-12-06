"""지금의 제주 주소. 누구나 볼 수 있습니다. (받아 넘기고 돌려주기만 합니다)"""

import time
from datetime import datetime, timedelta

import httpx
from fastapi import APIRouter, Query, Response

from config import settings
from services import hub, khoa, kma_hub
from services.places import SEA_STATION

router = APIRouter(tags=["지금의 제주"])


@router.get("/now")
def get_now(response: Response):
    """바다 → 해안 → 한라산 → 하늘 → 우주, 층마다 지금 값. 실패한 층은 null 이고 errors 에 이유가 있습니다."""
    response.headers["Cache-Control"] = "public, s-maxage=600, stale-while-revalidate=300"
    return hub.get_now()


_week: dict = {"at": 0.0, "day": "", "value": None}
_history_cache: dict[str, dict] = {}


@router.get("/now/history")
def get_history(day: str = Query(..., pattern=r"^\d{4}-\d{2}-\d{2}$")):
    """제주 ASOS 과거 시간 관측(오늘 포함 최근 30일). 현재 /now 값으로 대체하지 않습니다."""
    kst = hub.KST
    today = datetime.now(kst).date()
    try:
        selected = datetime.strptime(day, "%Y-%m-%d").date()
    except ValueError:
        return {"date": day, "status": "invalid", "records": [], "error": "날짜 형식이 올바르지 않아요."}
    if selected > today or selected < today - timedelta(days=29):
        return {"date": day, "status": "out_of_range", "records": [], "error": "최근 30일만 조회할 수 있어요."}
    if day in _history_cache:
        return _history_cache[day]
    if not settings.kma_hub_key:
        return {"date": day, "status": "unavailable", "records": [], "error": "기상청 API Hub 키가 없어요."}
    try:
        with httpx.Client(timeout=10) as http:
            records = kma_hub.fetch_asos_history(http, settings.kma_hub_key, selected.strftime("%Y%m%d"))
        value = {"date": day, "status": "ok" if records else "empty", "records": records, "source": "기상청 ASOS 제주시(184)", "unsupported": ["AWS", "조위", "수온", "위성", "ISS"]}
    except Exception as exc:
        value = {"date": day, "status": "error", "records": [], "error": str(exc)[:160]}
    _history_cache[day] = value
    return value


@router.get("/sea/tide-week")
def get_tide_week():
    """오늘 앞뒤 3일(7일)의 하루 물 높이 차(가장 높은 물 - 가장 낮은 물, 예측 조위). 6시간 저장.
    받지 못한 날은 range_cm 가 null 이고 error 에 이유(지어내지 않음). 달 모양은 웹이 계산합니다."""
    now = datetime.now(hub.KST)
    today = now.strftime("%Y%m%d")
    if _week["value"] is not None and _week["day"] == today and time.monotonic() - _week["at"] < 6 * 3600:
        return _week["value"]
    dates = [(now + timedelta(days=d)).strftime("%Y%m%d") for d in range(-3, 4)]
    with httpx.Client(timeout=5) as http:
        jobs = {d: (lambda d=d: khoa.fetch_tide_range(http, settings.data_go_kr_key, SEA_STATION["code"], d)) for d in dates}
        results, errors = hub.run_jobs(jobs)
    days = [{"date": f"{d[:4]}-{d[4:6]}-{d[6:]}", **(results[d] or {"high_cm": None, "low_cm": None, "range_cm": None}), "error": errors.get(d)} for d in dates]
    value = {"station": SEA_STATION["name"], "source": "국립해양조사원 예측 조위", "days": days}
    if any(x["range_cm"] is not None for x in days):
        _week.update(at=time.monotonic(), day=today, value=value)
    return value
