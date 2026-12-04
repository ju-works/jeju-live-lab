"""우주 주소: 우주정거장 궤도 요소. 궤도 요소는 하루에 몇 번만 바뀌어서 6시간 동안 저장해 둡니다."""

import time
from datetime import datetime, timedelta, timezone

import httpx
from fastapi import APIRouter, HTTPException, Response

from config import settings
from services import gk2a, iss

router = APIRouter(tags=["우주"])
CACHE_SECONDS = 6 * 60 * 60
_cache: dict = {"at": 0.0, "value": None}


@router.get("/space/tle")
def get_tle():
    """ISS 궤도 요소(TLE). 웹은 이 두 줄로 제주에서 우주 집이 지나가는 시각을 계산합니다."""
    if _cache["value"] is not None and time.monotonic() - _cache["at"] < CACHE_SECONDS:
        return _cache["value"]
    try:
        with httpx.Client(timeout=5) as http:
            value = iss.fetch_tle(http)
    except Exception as error:
        if _cache["value"] is not None:  # 실패하면 마지막으로 받은 값을 줍니다(궤도 요소는 며칠은 쓸 만함)
            return _cache["value"]
        raise HTTPException(status_code=502, detail=f"궤도 요소를 받지 못했어요: {type(error).__name__}") from error
    _cache.update(at=time.monotonic(), value=value)
    return value


_sat: dict = {"at": 0.0, "value": None}


@router.get("/space/satellite")
def get_satellite():
    """천리안 2A 한반도 위성 사진(그림 그대로). 키는 서버에만 있고, 10분 동안 저장해 둡니다.
    키가 없거나 실패하면 503 + 이유 — 화면은 사진 없이 "내 하늘 관측"만 보여 줍니다(지어내지 않음)."""
    if not settings.kma_hub_key:
        raise HTTPException(status_code=503, detail="위성 사진 키(KMA_HUB_KEY)가 아직 없어요.")
    if _sat["value"] is None or time.monotonic() - _sat["at"] >= 600:
        try:
            # API허브는 목록조회 연결을 재사용하면 이미지 응답이 멈추는 경우가 있어 새 연결을 씁니다.
            with httpx.Client(timeout=httpx.Timeout(60, connect=10), limits=httpx.Limits(max_keepalive_connections=0)) as http:
                value = gk2a.fetch_image(http, settings.kma_hub_key, datetime.now(timezone(timedelta(hours=9))))
        except Exception as error:
            if _sat["value"] is None:
                raise HTTPException(status_code=503, detail=f"위성 사진을 받지 못했어요: {type(error).__name__}") from None
        else:
            _sat.update(at=time.monotonic(), value=value)
    v = _sat["value"]
    return Response(
        v["bytes"],
        media_type=v["type"],
        headers={"X-Observed-At": v["observed_at"], "X-Channel": v["channel"], "X-Source": "KMA GK2A", "Access-Control-Expose-Headers": "X-Observed-At, X-Channel, X-Source", "Cache-Control": "public, s-maxage=600, stale-while-revalidate=300"},
    )
