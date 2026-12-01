"""지금의 제주 주소. 누구나 볼 수 있습니다. (받아 넘기고 돌려주기만 합니다)"""

from fastapi import APIRouter

from services import hub

router = APIRouter(tags=["지금의 제주"])


@router.get("/now")
def get_now():
    """바다 → 해안 → 한라산 → 하늘 → 우주, 층마다 지금 값. 실패한 층은 null 이고 errors 에 이유가 있습니다."""
    return hub.get_now()
