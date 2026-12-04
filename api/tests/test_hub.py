"""데이터 허브와 /now 주소 테스트. 진짜 API 대신 가짜 함수를 끼웁니다."""

from datetime import datetime

from fastapi.testclient import TestClient

import main
from services import hub

NOW = datetime(2026, 12, 1, 9, 50, tzinfo=hub.KST)


def fake_jobs(fail: set[str] = frozenset()):
    values = {
        "coast": {"temp": 16.2, "wind": 2.6},
        "coast_sky": {"sky_code": 3, "sky_label": "구름많음", "sky_next": []},
        "hallasan": {"temp": 6.3, "wind": 2.2},
        "tide": {"tide_cm": 90.0, "trend": "falling", "observed_at": "2026-12-01 09:00", "predicted": []},
        "water_temp": {"water_temp": 18.6, "observed_at": "2026-12-01 09:00:00"},
        "riseset": {"sunrise": "07:19", "sunset": "17:26", "moonrise": None, "moonset": "12:49"},
        "moon": {"moon_age": 22.2},
        "iss": {"lat": 10.0, "lon": 20.0, "altitude_km": 418.7},
    }

    def make(name):
        def job():
            if name in fail:
                raise RuntimeError("일부러 실패")
            return values[name]
        return job

    return {name: make(name) for name in values}


def test_sea_stations_north_south():
    results = {"water_temp": {"water_temp": 16.1, "observed_at": "a"}, "water_temp_DT_0010": {"water_temp": 18.0, "observed_at": "b"}}
    st = {s["name"]: s for s in hub.sea_stations(results)}
    assert st["제주"]["water_temp"] == 16.1 and st["제주"]["side"] == "north"
    assert st["서귀포"]["water_temp"] == 18.0 and st["서귀포"]["side"] == "south"
    assert st["모슬포"]["water_temp"] is None  # 못 받은 곳은 비움


def test_one_failure_keeps_other_layers():
    results, errors = hub.run_jobs(fake_jobs(fail={"tide", "iss"}))
    value = hub.assemble(results, errors, NOW)
    layers = value["layers"]
    assert layers["space"] is None
    assert layers["sea"]["tide_cm"] is None          # 조위만 실패
    assert layers["sea"]["water_temp"] == 18.6       # 수온은 그대로
    assert layers["hallasan"]["temp"] == 6.3
    assert set(value["errors"]) == {"tide", "iss"}


def test_error_message_hides_key(monkeypatch):
    monkeypatch.setattr(hub.settings, "data_go_kr_key", "SECRET123")
    monkeypatch.setattr(hub.settings, "kma_hub_key", "HUBSECRET456")

    def leaky():
        raise RuntimeError("url?serviceKey=SECRET123&authKey=HUBSECRET456 failed")

    _, errors = hub.run_jobs({"coast": leaky})
    assert "SECRET123" not in errors["coast"]
    assert "HUBSECRET456" not in errors["coast"]


def test_now_route(monkeypatch):
    monkeypatch.setattr(hub, "build_jobs", lambda http, key, now: fake_jobs())
    monkeypatch.setitem(hub._cache, "value", None)
    client = TestClient(main.app)
    response = client.get("/now")
    body = response.json()
    assert "s-maxage=600" in response.headers["cache-control"]
    assert body["layers"]["coast"]["place"] == "제주시"
    assert body["layers"]["hallasan"]["height_m"] == 1947
    assert body["layers"]["sky"]["moon_age"] == 22.2


def test_status_never_returns_key(monkeypatch):
    monkeypatch.setattr(main.settings, "data_go_kr_key", "SECRET123")
    body = TestClient(main.app).get("/status").json()
    assert "SECRET123" not in str(body)
    assert body["data_go_kr_key"] is True


def test_tle_route_falls_back_to_last_value(monkeypatch):
    from routers import space

    monkeypatch.setitem(space._cache, "value", {"line1": "1 25544U", "line2": "2 25544"})
    monkeypatch.setitem(space._cache, "at", 0.0)  # 오래된 값

    def broken(http):
        raise RuntimeError("down")

    monkeypatch.setattr(space.iss, "fetch_tle", broken)
    body = TestClient(main.app).get("/space/tle").json()
    assert body["line1"] == "1 25544U"


def test_tle_route_502_without_any_value(monkeypatch):
    from routers import space

    monkeypatch.setitem(space._cache, "value", None)
    monkeypatch.setattr(space.iss, "fetch_tle", lambda http: (_ for _ in ()).throw(RuntimeError("down")))
    assert TestClient(main.app).get("/space/tle").status_code == 502
