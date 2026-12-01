"""공공 API 가 실제로 어떤 모양으로 답하는지 확인하는 도구. (개발할 때만 씁니다)

실행:  python tools/probe.py            (api 폴더에서)

왜 만들었나: 응답 모양을 추측해서 코드를 짜지 않기 위해서입니다.
각 API 를 한 번씩 불러 보고, 응답의 앞부분과 항목 이름을 보여 줍니다.
키 값은 화면에 찍지 않습니다(오류 글에 섞여 나오면 가립니다).
"""

import json
import os
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

KST = timezone(timedelta(hours=9))


def load_key() -> str:
    env = Path(__file__).resolve().parent.parent / ".env"
    if env.exists():
        for line in env.read_text(encoding="utf-8").splitlines():
            if line.startswith("DATA_GO_KR_KEY="):
                return line.split("=", 1)[1].strip()
    return os.getenv("DATA_GO_KR_KEY", "").strip()


KEY = load_key()


def hide(text: str) -> str:
    return text.replace(KEY, "(키 가림)") if KEY else text


def call(name: str, url: str, params: dict) -> None:
    query = urllib.parse.urlencode({"serviceKey": KEY, **params})
    print(f"\n===== {name} =====")
    try:
        with urllib.request.urlopen(f"{url}?{query}", timeout=15) as response:
            body = response.read().decode("utf-8", errors="replace")
            print("HTTP", response.status)
    except Exception as error:  # 어떤 오류든 다음 API 확인은 계속합니다
        print("오류:", hide(str(error)))
        return
    print(hide(body[:1500]))


def main() -> None:
    if not KEY:
        sys.exit("api/.env 에 DATA_GO_KR_KEY 가 없습니다.")
    now = datetime.now(KST)
    # 초단기실황은 매시 정시 자료가 40분쯤 뒤에 나옵니다. 넉넉히 한 시간 전 정시로 묻습니다.
    base = (now - timedelta(hours=1)).replace(minute=0)
    today = now.strftime("%Y%m%d")

    # 기상청 단기예보 — 초단기실황 (제주시 쪽 격자, 한라산 쪽 격자)
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
    from services.grid import to_grid  # 격자 번호는 추측하지 않고 변환식으로 계산합니다

    places = {"제주시": (33.4996, 126.5312), "한라산 정상 부근": (33.3617, 126.5292), "서귀포": (33.2541, 126.5600)}
    for label, (lat, lon) in places.items():
        nx, ny = to_grid(lat, lon)
        call(
            f"초단기실황 {label} nx={nx} ny={ny}",
            "https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getUltraSrtNcst",
            {"pageNo": 1, "numOfRows": 20, "dataType": "JSON", "base_date": base.strftime("%Y%m%d"),
             "base_time": base.strftime("%H%M"), "nx": nx, "ny": ny},
        )

    # 한국천문연구원 — 출몰시각(지역 이름으로), 월령
    call("출몰시각 (제주)", "https://apis.data.go.kr/B090041/openapi/service/RiseSetInfoService/getAreaRiseSetInfo",
         {"locdate": today, "location": "제주"})
    call("월령", "https://apis.data.go.kr/B090041/openapi/service/LunPhInfoService/getLunPhInfo",
         {"solYear": now.strftime("%Y"), "solMonth": now.strftime("%m"), "solDay": now.strftime("%d")})

    # 국립해양조사원 — 실측·예측 조위. 제주 관측소 코드는 응답의 관측소 이름으로 확인합니다.
    for code in ("DT_0004", "DT_0010", "DT_0022", "DT_0023"):
        call(f"조위 {code}", "https://apis.data.go.kr/1192136/surveyTideLevel",
             {"type": "json", "obsCode": code, "reqDate": today, "min": 60, "numOfRows": 3})


if __name__ == "__main__":
    main()
