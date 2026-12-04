"""지금의 제주 주소. 누구나 볼 수 있습니다. (받아 넘기고 돌려주기만 합니다)"""

import time
from datetime import datetime, timedelta

import httpx
from fastapi import APIRouter, Response

from config import settings
from services import hub, khoa
from services.places import SEA_STATION

router = APIRouter(tags=["지금의 제주"])


@router.get("/now")
def get_now(response: Response):
    """바다 → 해안 → 한라산 → 하늘 → 우주, 층마다 지금 값. 실패한 층은 null 이고 errors 에 이유가 있습니다."""
    response.headers["Cache-Control"] = "public, s-maxage=600, stale-while-revalidate=300"
    return hub.get_now()


_week: dict = {"at": 0.0, "day": "", "value": None}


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
