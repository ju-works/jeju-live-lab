"""우주 주소: 우주정거장 궤도 요소. 궤도 요소는 하루에 몇 번만 바뀌어서 6시간 동안 저장해 둡니다."""

import time

import httpx
from fastapi import APIRouter, HTTPException

from services import iss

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
