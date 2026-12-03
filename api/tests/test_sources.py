"""공공 API 응답 읽기 테스트. 2026-12-01 에 실제로 받은 응답(tests/fixtures)으로 확인합니다.

진짜 API 는 부르지 않습니다(키 없이, 인터넷 없이도 테스트가 돌아야 하므로).
"""

import json
from datetime import datetime
from pathlib import Path

import pytest

from services import iss, kasi, khoa, kma
from services.grid import to_grid
from services.places import COAST_GRID, HALLASAN_GRID

FIXTURES = Path(__file__).parent / "fixtures"


def load(name: str):
    text = (FIXTURES / name).read_text(encoding="utf-8")
    return json.loads(text) if name.endswith(".json") else text


def test_grid_matches_kma_official_value_for_seoul():
    # 기상청 활용가이드에 나오는 서울 격자 (60, 127)
    assert to_grid(37.5665, 126.9780) == (60, 127)


def test_jeju_grids():
    assert COAST_GRID == (53, 38)
    assert HALLASAN_GRID == (53, 35)


@pytest.mark.parametrize(
    "now, expected",
    [
        (datetime(2026, 12, 1, 9, 44), ("20261201", "0800")),  # 9시 자료는 아직 → 8시
        (datetime(2026, 12, 1, 9, 45), ("20261201", "0900")),
        (datetime(2026, 12, 1, 0, 10), ("20261130", "2300")),  # 자정 직후는 전날 23시
    ],
)
def test_kma_base_time(now, expected):
    assert kma.base_time(now) == expected


def test_parse_ultra():
    result = kma.parse_ultra(load("kma_ultra_hallasan.json"))
    assert result["temp"] == 6.3
    assert result["wind"] == 2.2
    assert result["wind_dir"] == 218
    assert result["pty_label"] == "없음"
    assert result["observed_at"] == "2026-12-01 08:00"


def test_parse_ultra_error_code():
    with pytest.raises(ValueError):
        kma.parse_ultra({"response": {"header": {"resultCode": "03", "resultMsg": "NO_DATA"}}})


def test_parse_riseset():
    result = kasi.parse_riseset(load("kasi_riseset.xml"))
    assert result["sunrise"] == "07:19"
    assert result["sunset"] == "17:26"
    assert result["moonrise"] is None  # 그날 달이 뜨지 않음("----")
    assert result["moonset"] == "12:49"


def test_parse_moon():
    assert kasi.parse_moon(load("kasi_moon.xml")) == {"moon_age": 22.2}


def test_parse_tide_uses_observed_value_and_predicted_trend():
    result = khoa.parse_tide(load("khoa_tide.json"))
    assert result["station"] == "제주"
    assert result["observed_at"] == "2026-12-01 09:00"   # 실측은 9시까지
    assert result["tide_cm"] == 90.0
    assert result["trend"] == "falling"                   # 예측 96.2 → 86.1
    assert len(result["predicted"]) == 24


def test_parse_water_temp():
    result = khoa.parse_water_temp(load("khoa_watertemp.json"))
    assert result["water_temp"] == 18.6


def test_parse_iss():
    result = iss.parse_iss(load("iss.json"))
    assert -90 <= result["lat"] <= 90
    assert result["altitude_km"] > 300


def test_parse_ultra_fcst_picks_current_hour_sky():
    now = datetime(2026, 12, 1, 10, 5)
    result = kma.parse_ultra_fcst(load("kma_ultra_fcst_coast.json"), now)
    assert result["sky_code"] == 3
    assert result["sky_label"] == "구름많음"
    assert result["sky_next"][2]["time"] == "12:00"
    assert result["sky_next"][2]["sky_code"] == 1
    assert result["sky_next"][2]["sky_label"] == "맑음"
    # 같은 시각의 바람 예보도 함께 (실제 응답 12시 WSD 2)
    assert result["sky_next"][2]["wind"] == 2.0
    assert result["sky_next"][0]["wind_dir"] is not None


def test_fcst_base_time():
    assert kma.fcst_base_time(datetime(2026, 12, 1, 10, 44)) == ("20261201", "0930")
    assert kma.fcst_base_time(datetime(2026, 12, 1, 10, 45)) == ("20261201", "1030")


def test_parse_tle():
    result = iss.parse_tle(load("iss_tle.json"))
    assert result["line1"].startswith("1 25544U")
    assert result["line2"].startswith("2 25544")
    assert result["epoch"].startswith("2026-11-29")


def test_parse_tide_range():
    out = khoa.parse_tide_range(load("khoa_tide.json"))
    assert out["range_cm"] == round(out["high_cm"] - out["low_cm"], 1) and out["range_cm"] > 0


def test_parse_tle_rejects_other_satellite():
    with pytest.raises(ValueError):
        iss.parse_tle({"line1": "1 99999U", "line2": "2 99999", "tle_timestamp": 0})
