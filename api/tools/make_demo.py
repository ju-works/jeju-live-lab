"""데모 데이터 만들기 — 2026-12-01 에 실제로 받은 응답(tests/fixtures)을 서버와 같은 방법으로 읽어
web/public/demo/now.json 으로 저장합니다. 서버가 꺼져 있거나 키가 없을 때 웹이 이 값을 "데모"로 보여 줍니다.

- 값은 지어내지 않습니다. 모두 fixtures 의 실제 응답에서 서버의 parse 함수로 꺼낸 값입니다.
- 제주시 칸은 초단기실황 응답을 저장해 두지 않아서, 같은 날 받은 초단기예보(10시 값)의 기온·풍속·풍향을 씁니다.
  그래서 출처에 "초단기예보 10시 값"이라고 적습니다.

실행: cd api → .venv/bin/python tools/make_demo.py
"""

import json
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from services import hub, iss, kasi, khoa, kma  # noqa: E402

FIX = ROOT / "tests" / "fixtures"
OUT = ROOT.parent / "web" / "public" / "demo" / "now.json"
AT = datetime(2026, 12, 1, 10, 0, tzinfo=hub.KST)


def load(name: str):
    text = (FIX / name).read_text(encoding="utf-8")
    return json.loads(text) if name.endswith(".json") else text


def coast_from_forecast(data: dict, at: datetime) -> dict:
    """초단기예보 응답에서 그 시각의 기온(T1H) · 풍속(WSD) · 풍향(VEC) · 습도(REH) · 강수형태(PTY)."""
    want = at.strftime("%Y%m%d%H00")
    values = {i["category"]: i["fcstValue"] for i in data["response"]["body"]["items"]["item"]
              if i["fcstDate"] + i["fcstTime"] == want}
    num = lambda k: float(values[k]) if k in values else None  # noqa: E731
    pty = int(values["PTY"]) if "PTY" in values else None
    return {
        "temp": num("T1H"), "wind": num("WSD"), "wind_dir": num("VEC"), "humidity": num("REH"),
        "rain_1h": 0.0 if values.get("RN1") == "강수없음" else None,
        "pty": pty, "pty_label": kma.PTY_LABEL.get(pty) if pty is not None else None,
        "observed_at": f"{want[:4]}-{want[4:6]}-{want[6:8]} {want[8:10]}:00",
    }


def main():
    fcst = load("kma_ultra_fcst_coast.json")
    results = {
        "coast": coast_from_forecast(fcst, AT),
        "coast_sky": kma.parse_ultra_fcst(fcst, AT),
        "hallasan": kma.parse_ultra(load("kma_ultra_hallasan.json")),
        "tide": khoa.parse_tide(load("khoa_tide.json")),
        "water_temp": khoa.parse_water_temp(load("khoa_watertemp.json")),
        "riseset": kasi.parse_riseset(load("kasi_riseset.xml")),
        "moon": kasi.parse_moon(load("kasi_moon.xml")),
        "iss": iss.parse_iss(load("iss.json")),
    }
    value = hub.assemble(results, {}, AT)
    value["layers"]["coast"]["source"] = "기상청 (초단기예보 10시 값)"
    value["demo"] = {"note": "2026-12-01 에 실제로 받은 공공데이터 응답을 다시 보여 주는 데모예요.", "recorded": "2026-12-01"}
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"저장: {OUT}")
    tle_out = OUT.parent / "iss_tle.json"
    tle_out.write_text(json.dumps(iss.parse_tle(load("iss_tle.json")), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"저장: {tle_out}")


if __name__ == "__main__":
    main()
