"""API허브에서 확인한 응답 모양과 제주 지점 선택을 검사합니다."""

from datetime import datetime, timezone, timedelta

from services import kma_hub


class FakeResponse:
    def __init__(self, data):
        self.data = data

    def raise_for_status(self):
        pass

    def json(self):
        return self.data


class FakeHttp:
    def __init__(self):
        self.calls = []

    def get(self, url, params, headers, timeout=None):
        self.calls.append((url, params, timeout))
        if url == kma_hub.AWS_URL:
            return FakeResponse({"data": [{"STN": 871, "YYMMDDHHMI": 202612041557, "TA": 9.3, "WS10": 4.7}]})
        if url.endswith("kma_sfctm2.php"):
            return FakeResponse([{"STN_ID": "184", "TM": "202612041500", "SI": "1.28"}])
        if url.endswith("kma_sfctm_uv.php"):
            return FakeResponse([{"STN_ID": "13", "TM": "202612041500", "UV_B": "1.2"}])
        return FakeResponse([
            {"REG_KO": "제주도북부앞바다", "WRN": "풍랑  ", "LVL": "예비  ", "TM_FC": "202612041200"},
            {"REG_KO": "서울", "WRN": "한파", "LVL": "주의", "TM_FC": "202612041200"},
        ])


def test_jeju_observations_and_warning_filter():
    http = FakeHttp()
    now = datetime(2026, 12, 4, 16, 10, tzinfo=timezone(timedelta(hours=9)))
    aws = kma_hub.fetch_mountain_aws(http, "secret")
    solar = kma_hub.fetch_jeju_solar(http, "secret", now)
    uv = kma_hub.fetch_gosan_uv(http, "secret", now)
    warnings = kma_hub.fetch_jeju_warnings(http, "secret")
    assert aws["place"] == "윗세오름" and aws["temp"] == 9.3
    assert solar["mj_m2"] == 1.28 and solar["observed_at"] == "2026-12-04 15:00"
    assert uv["place"] == "고산" and uv["index"] == 1.2
    assert len(warnings) == 1 and warnings[0]["level"] == "예비"
    assert http.calls[1][1]["tm"] == "202612041500"
    assert http.calls[2][1]["stn"] == 13
    assert http.calls[0][2] == kma_hub.HUB_TIMEOUT
    assert http.calls[3][2] == kma_hub.HUB_TIMEOUT


def test_missing_and_sentinel_values_stay_empty():
    assert kma_hub._number("-9") is None
    assert kma_hub._number("-99", -50) is None
    assert kma_hub._time("bad") == ""


def test_asos_history_maps_supported_fields():
    http = FakeHttp()
    http.get = lambda url, params, headers, timeout=None: FakeResponse([{"TM": "202612041500", "TA": "8.1", "WD": "180", "WS": "2.4", "HM": "70", "RN": "0", "SI": "1.2", "CA_TOT": "6"}])
    rows = kma_hub.fetch_asos_history(http, "secret", "20261204")
    assert rows[0]["temp"] == 8.1 and rows[0]["wind_dir"] == 180 and rows[0]["cloud"] == 6
