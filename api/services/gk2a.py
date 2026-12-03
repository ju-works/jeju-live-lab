"""천리안 2A호(GK2A) 위성 영상 — 기상청 API허브(apihub.kma.go.kr).

- 키: KMA_HUB_KEY (API허브 인증키, 공공데이터포털 키와 다름). api/.env 에만 둡니다.
- 낮에는 가시 채널(VI006, 눈으로 보는 것과 비슷), 밤에는 적외 채널(IR105, 구름 꼭대기 온도)로 봅니다.
- 영상은 몇 분 늦게 올라오므로 20분 전을 10분 단위로 내려서 부릅니다.
- 주의: 주소 모양은 API허브 안내(GK2A LE1B 영상 조회)를 따랐지만, 이 저장소에서는 아직 실제 키로 확인하지 못했습니다.
"""

from datetime import datetime, timedelta, timezone

URL = "https://apihub.kma.go.kr/api/typ05/api/GK2A/LE1B/{channel}/KO/image"
SOURCE = "기상청 천리안위성 2A호(GK2A) · 한반도 영역"


def pick(now_kst: datetime) -> tuple[str, datetime]:
    """(채널, 관측 시각 UTC). 제주 기준 7~17시는 가시, 그 밖은 적외."""
    channel = "VI006" if 7 <= now_kst.hour < 17 else "IR105"
    at = now_kst.astimezone(timezone.utc) - timedelta(minutes=20)
    return channel, at.replace(minute=at.minute - at.minute % 10, second=0, microsecond=0)


def fetch_image(http, key: str, now_kst: datetime) -> dict:
    """{bytes, type, channel, observed_at(KST ISO)}. 그림이 아니면 오류."""
    channel, at = pick(now_kst)
    res = http.get(URL.format(channel=channel), params={"date": at.strftime("%Y%m%d%H%M"), "authKey": key})
    res.raise_for_status()
    kind = res.headers.get("content-type", "")
    if not kind.startswith("image/"):
        raise ValueError(f"그림이 아닌 답이 왔어요({kind[:30]})")
    return {"bytes": res.content, "type": kind, "channel": channel, "observed_at": at.astimezone(timezone(timedelta(hours=9))).isoformat()}
