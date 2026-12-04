"""천리안 2A호 한반도 영상 — 기상청 API허브의 신규 자료조회 API."""

import re
import httpx
from datetime import datetime, timedelta, timezone

LIST_URL = "https://apihub.kma.go.kr/api/typ01/url/sat_file_data_list.php"
IMAGE_URL = "https://apihub.kma.go.kr/api/typ01/url/sat_file_img_down.php"
KST = timezone(timedelta(hours=9))
SOURCE = "기상청 천리안위성 2A호(GK2A) · 한반도 영역"


def pick(now_kst: datetime) -> str:
    """제주 기준 낮에는 가시, 밤에는 적외 채널을 선택합니다."""
    return "VI006" if 7 <= now_kst.hour < 17 else "IR105"


def latest_time(listing: str, channel: str, now_utc: datetime, interval_minutes: int = 1) -> datetime | None:
    """이미지 목록의 실제 관측 시각 중 현재까지의 가장 최근 값을 찾습니다."""
    pattern = rf"gk2a_ami_le1b_{channel.lower()}_ko[^,\r\n]*?_(\d{{12}})\.srv\.png"
    times = (
        datetime.strptime(match, "%Y%m%d%H%M").replace(tzinfo=timezone.utc)
        for match in re.findall(pattern, listing, flags=re.IGNORECASE)
    )
    return max((at for at in times if at <= now_utc and at.minute % interval_minutes == 0), default=None)


def fetch_image(http, key: str, now_kst: datetime) -> dict:
    """신청한 목록조회·이미지 다운로드 API로 실제 PNG를 받습니다."""
    channel = pick(now_kst)
    try:
        return _fetch_channel(http, key, now_kst, channel)
    except (httpx.HTTPError, ValueError):
        # 가시 영상 제공이 늦거나 실패하면 같은 위성의 실제 적외 영상으로 비교합니다.
        if channel != "IR105":
            try:
                return _fetch_channel(http, key, now_kst, "IR105")
            except (httpx.HTTPError, ValueError):
                pass
        # 최신 목록에 올라온 파일도 제공이 지연될 수 있어 직전 관측분을 확인합니다.
        return _fetch_channel(http, key, now_kst - timedelta(minutes=10), "IR105")


def _fetch_channel(http, key: str, now_kst: datetime, channel: str) -> dict:
    now_utc = now_kst.astimezone(timezone.utc)
    at = None
    for day in (now_utc.date(), (now_utc - timedelta(days=1)).date()):
        listing = http.get(LIST_URL, params={
            "type": "img", "lvl": "l1b", "chn": channel.lower(), "area": "ko",
            "tm": day.strftime("%Y%m%d"), "authKey": key,
        })
        listing.raise_for_status()
        # 적외 대체 영상은 화면 갱신 주기에 맞춰 10분 간격 관측분을 사용합니다.
        at = latest_time(listing.text, channel, now_utc, 10 if channel == "IR105" else 1)
        if at is not None:
            break
    if at is None:
        raise ValueError("최근 위성 영상 목록이 없습니다")

    image = http.get(IMAGE_URL, params={
        "lvl": "l1b", "chn": channel.lower(), "area": "ko",
        "tm": at.strftime("%Y%m%d%H%M"), "authKey": key,
    })
    image.raise_for_status()
    # API허브는 PNG 본문에 ZIP Content-Type을 붙이기도 합니다. 실제 파일 서명으로 확인합니다.
    if not image.content.startswith(b"\x89PNG\r\n\x1a\n"):
        raise ValueError("위성 이미지가 아닌 응답입니다")
    return {
        "bytes": image.content,
        "type": "image/png",
        "channel": channel,
        "observed_at": at.astimezone(KST).isoformat(),
    }
