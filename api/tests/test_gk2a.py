from datetime import datetime, timedelta, timezone

import pytest
import httpx
from fastapi.testclient import TestClient

from config import settings
from main import app
from services import gk2a

KST = timezone(timedelta(hours=9))


def test_pick_day_and_night():
    assert gk2a.pick(datetime(2026, 12, 3, 13, 47, tzinfo=KST)) == "VI006"
    assert gk2a.pick(datetime(2026, 12, 3, 22, 5, tzinfo=KST)) == "IR105"


class FakeRes:
    def __init__(self, text="", content=b""):
        self.text, self.content = text, content

    def raise_for_status(self):
        pass


class FakeHttp:
    def __init__(self, image=b"\x89PNG\r\n\x1a\nimage"):
        self.image, self.calls = image, []

    def get(self, url, params):
        self.calls.append((url, params))
        if url == gk2a.LIST_URL:
            return FakeRes(text="\n".join([
                "gk2a_ami_le1b_vi006_ko005lc_202612030440.srv.png,=",
                "gk2a_ami_le1b_vi006_ko005lc_202612030450.srv.png,=",
            ]))
        return FakeRes(content=self.image)


def test_fetch_image_ok_and_rejects_non_image():
    http = FakeHttp()
    out = gk2a.fetch_image(http, "k", datetime(2026, 12, 3, 13, 47, tzinfo=KST))
    assert out["channel"] == "VI006" and out["observed_at"].startswith("2026-12-03T13:40")
    assert out["type"] == "image/png"
    assert http.calls[0][0] == gk2a.LIST_URL
    assert http.calls[1][0] == gk2a.IMAGE_URL
    assert http.calls[1][1]["tm"] == "202612030440"
    with pytest.raises(ValueError):
        gk2a.fetch_image(FakeHttp(b"not an image"), "k", datetime(2026, 12, 3, 13, 47, tzinfo=KST))


def test_no_key_gives_503(monkeypatch):
    monkeypatch.setattr(settings, "kma_hub_key", "")
    res = TestClient(app).get("/space/satellite")
    assert res.status_code == 503 and "KMA_HUB_KEY" in res.json()["detail"]


def test_visible_timeout_falls_back_to_real_infrared():
    class InfraredHttp(FakeHttp):
        def get(self, url, params):
            if params["chn"] == "vi006":
                raise httpx.ReadTimeout("visible unavailable")
            if url == gk2a.LIST_URL:
                return FakeRes(text="gk2a_ami_le1b_ir105_ko020lc_202612030440.srv.png,=")
            return FakeRes(content=self.image)

    out = gk2a.fetch_image(InfraredHttp(), "k", datetime(2026, 12, 3, 13, 47, tzinfo=KST))
    assert out["channel"] == "IR105"
    assert out["observed_at"].startswith("2026-12-03T13:40")
    assert out["bytes"].startswith(b"\x89PNG")


def test_delayed_latest_infrared_uses_previous_observation():
    class DelayedHttp(FakeHttp):
        def get(self, url, params):
            if params["chn"] == "vi006":
                raise httpx.ReadTimeout("visible unavailable")
            if url == gk2a.LIST_URL:
                return FakeRes(text="\n".join([
                    "gk2a_ami_le1b_ir105_ko020lc_202612030430.srv.png,=",
                    "gk2a_ami_le1b_ir105_ko020lc_202612030440.srv.png,=",
                ]))
            if params["tm"] == "202612030440":
                raise httpx.ReadTimeout("latest delayed")
            return FakeRes(content=self.image)

    out = gk2a.fetch_image(DelayedHttp(), "k", datetime(2026, 12, 3, 13, 47, tzinfo=KST))
    assert out["channel"] == "IR105"
    assert out["observed_at"].startswith("2026-12-03T13:30")
