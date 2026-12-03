from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from config import settings
from main import app
from services import gk2a

KST = timezone(timedelta(hours=9))


def test_pick_day_and_night():
    ch, at = gk2a.pick(datetime(2026, 12, 3, 13, 47, tzinfo=KST))
    assert ch == "VI006" and at.strftime("%Y%m%d%H%M") == "202612030420"  # 13:27 KST → 04:20 UTC
    assert gk2a.pick(datetime(2026, 12, 3, 22, 5, tzinfo=KST))[0] == "IR105"


class FakeRes:
    def __init__(self, kind):
        self.headers, self.content = {"content-type": kind}, b"\x89PNG"

    def raise_for_status(self):
        pass


class FakeHttp:
    def __init__(self, kind):
        self.kind, self.calls = kind, []

    def get(self, url, params):
        self.calls.append((url, params))
        return FakeRes(self.kind)


def test_fetch_image_ok_and_rejects_non_image():
    http = FakeHttp("image/png")
    out = gk2a.fetch_image(http, "k", datetime(2026, 12, 3, 13, 47, tzinfo=KST))
    assert out["channel"] == "VI006" and out["observed_at"].startswith("2026-12-03T13:20")
    assert "VI006/KO/image" in http.calls[0][0]
    with pytest.raises(ValueError):
        gk2a.fetch_image(FakeHttp("application/json"), "k", datetime(2026, 12, 3, 13, 47, tzinfo=KST))


def test_no_key_gives_503(monkeypatch):
    monkeypatch.setattr(settings, "kma_hub_key", "")
    res = TestClient(app).get("/space/satellite")
    assert res.status_code == 503 and "KMA_HUB_KEY" in res.json()["detail"]
