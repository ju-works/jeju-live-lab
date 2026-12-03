"""말투 다듬기 테스트. 진짜 Gemini 대신 가짜 함수를 씁니다."""

import json

from fastapi.testclient import TestClient

import main
from services import polish

CARDS = [
    {"id": "wind.calm", "text": "지금 바람은 초속 1.0m예요. 1초에 1.0m를 움직이는 약한 바람이에요."},
    {"id": "temp.mild", "text": "제주시는 18℃, 한라산은 6.3℃예요."},
]


def reply(items):
    return lambda prompt: json.dumps({"items": items}, ensure_ascii=False)


def test_no_key_returns_reviewed_sentences():
    out = polish.polish("g34", CARDS, None)
    assert out["mode"] == "rule" and out["reason"] == "키가 없어요"
    assert [i["text"] for i in out["items"]] == [c["text"] for c in CARDS]
    assert not any(i["polished"] for i in out["items"])


def test_good_polish_is_used():
    out = polish.polish("g12", CARDS, reply([{"id": "wind.calm", "text": "바람이 초속 1m로 살랑살랑 불어요. 1초에 1m 가는 약한 바람이에요!"}]))
    assert out["mode"] == "ai"
    assert out["items"][0]["polished"] is True
    assert out["items"][1]["polished"] is False  # 답이 없던 카드는 원래 문장


def test_new_or_missing_numbers_are_rejected():
    assert polish.check("기온은 18℃예요.", "기온은 19℃예요.") is None
    assert polish.check("기온은 18℃, 한라산은 6.3℃예요.", "기온은 18℃예요.") is None
    assert polish.check("기온은 18℃예요.", "오늘은 18℃! 2026년 최고 기온이에요.") is None
    assert polish.check("기온은 18℃예요.", "포근한 18℃예요.") == "포근한 18℃예요."


def test_banned_words_unknown_ids_bad_json():
    assert polish.check("바람이 불어요.", "바람 명소에 가 보세요.") is None
    out = polish.polish("g5", CARDS, reply([{"id": "made.up", "text": "새 카드"}]))
    assert out["mode"] == "rule"
    out = polish.polish("g5", CARDS, lambda p: "그냥 글자")
    assert out["mode"] == "rule"


def test_errors_fall_back():
    def boom(prompt):
        raise TimeoutError("느림")

    out = polish.polish("k", CARDS, boom)
    assert out["mode"] == "rule" and "TimeoutError" in out["reason"]


def test_route_without_key():
    client = TestClient(main.app)
    main.settings.gemini_api_key = ""
    r = client.post("/ai/polish", json={"age": "g34", "items": CARDS})
    assert r.status_code == 200 and r.json()["mode"] == "rule"
    assert client.post("/ai/polish", json={"age": "어른", "items": CARDS}).status_code == 400


def test_kids_feature_has_no_limit_or_user_key():
    """아이 기능은 '3회 무료' 같은 횟수 제한도, 사용자 본인 키도 요구하지 않아요(키는 서버 .env 에만)."""
    client = TestClient(main.app)
    main.settings.gemini_api_key = ""
    for _ in range(10):
        r = client.post("/ai/polish", json={"age": "g12", "items": CARDS})
        assert r.status_code == 200 and r.json()["mode"] == "rule"
        assert [i["text"] for i in r.json()["items"]] == [c["text"] for c in CARDS]


def test_cors_allows_emulator_web():
    """앱(에뮬레이터) 안에서 연 웹 화면(http://10.0.2.2:3100)이 서버를 부를 수 있어요."""
    client = TestClient(main.app)
    r = client.get("/health", headers={"Origin": "http://10.0.2.2:3100"})
    assert r.headers.get("access-control-allow-origin") == "http://10.0.2.2:3100"
    r = client.get("/health", headers={"Origin": "http://evil.example"})
    assert "access-control-allow-origin" not in r.headers
