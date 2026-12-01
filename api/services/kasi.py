"""한국천문연구원 — 출몰시각 정보, 월령 정보. 두 API 모두 XML 로만 답합니다.

응답 모양은 2026-12-01 실제 호출로 확인했습니다 (tests/fixtures/kasi_riseset.xml, kasi_moon.xml).
  출몰시각: sunrise · sunset · moonrise · moonset (값은 "0719  " 처럼 HHMM 뒤에 공백, 없으면 "----")
  월령: lunAge (달의 나이, 일)
"""

import xml.etree.ElementTree as ET
from datetime import datetime

RISESET_URL = "https://apis.data.go.kr/B090041/openapi/service/RiseSetInfoService/getAreaRiseSetInfo"
MOON_URL = "https://apis.data.go.kr/B090041/openapi/service/LunPhInfoService/getLunPhInfo"


def _item(xml_text: str) -> ET.Element:
    root = ET.fromstring(xml_text)
    code = root.findtext("header/resultCode")
    if code != "00":
        raise ValueError(f"천문연구원 응답 오류: {root.findtext('header/resultMsg')}")
    item = root.find("body/items/item")
    if item is None:
        raise ValueError("천문연구원 응답에 자료가 없습니다.")
    return item


def _clock(text: str | None) -> str | None:
    """'0719  ' → '07:19'. 그날 뜨거나 지지 않으면('----') None."""
    value = (text or "").strip()
    if len(value) < 4 or not value[:4].isdigit():
        return None
    return f"{value[:2]}:{value[2:4]}"


def parse_riseset(xml_text: str) -> dict:
    item = _item(xml_text)
    return {key: _clock(item.findtext(key)) for key in ("sunrise", "sunset", "moonrise", "moonset")}


def parse_moon(xml_text: str) -> dict:
    item = _item(xml_text)
    return {"moon_age": float(item.findtext("lunAge"))}


def fetch_riseset(http, key: str, location: str, now: datetime) -> dict:
    response = http.get(RISESET_URL, params={"serviceKey": key, "locdate": now.strftime("%Y%m%d"), "location": location})
    response.raise_for_status()
    return parse_riseset(response.text)


def fetch_moon(http, key: str, now: datetime) -> dict:
    params = {"serviceKey": key, "solYear": now.strftime("%Y"), "solMonth": now.strftime("%m"), "solDay": now.strftime("%d")}
    response = http.get(MOON_URL, params=params)
    response.raise_for_status()
    return parse_moon(response.text)
