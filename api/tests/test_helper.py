"""기능 도우미(/ai/helper): 채팅 아님, 사실 안에서만, 짧은 JSON, 실패해도 정해진 카드."""

import json

import pytest
from fastapi.testclient import TestClient

import main
from services import helper

BODY = {"kind": "wonder", "mascot": "sprout", "topic": "오름", "facts": ["제주에는 오름이라는 작은 화산이 368곳 정리되었어요.", "한라산 둘레에 봉긋봉긋 있어요."]}


@pytest.fixture(autouse=True)
def fresh_cache():
    helper._cache.clear()


def good(**over):
    card = {"title": "작은 화산, 오름", "body": "오름은 작은 화산이야. 368곳이 정리되었어.", "tip": "사진 속 언덕을 세어 볼까?"}
    card.update(over)
    return lambda prompt: json.dumps(card, ensure_ascii=False)


def test_no_key_gives_fixed_card():
    r = helper.helper(BODY)
    assert r["mode"] == "rule" and r["reason"] == "키가 없어요"
    assert r["title"] == "오름" and r["body"].startswith("제주에는 오름") and r["tip"] == helper.TIP["wonder"]
    assert helper.helper(BODY) == r  # 늘 같은 글


def test_good_reply_is_used_and_cached():
    calls = []

    def call(prompt):
        calls.append(prompt)
        return good()(prompt)

    a = helper.helper(BODY, call)
    b = helper.helper(BODY, call)
    assert a["mode"] == "ai" and a["title"] == "작은 화산, 오름" and a == b
    assert len(calls) == 1  # 같은 요청은 다시 안 부름
    assert "새싹" in calls[0] and "368" in calls[0]  # 최소 문맥: 친구 · 주제 · 사실


def test_shared_number_check_normalizes_decimal_zeroes():
    assert helper.numbers("1.0m, 18.30℃") == ["1", "18.3"]


@pytest.mark.parametrize(
    "call,reason",
    [
        (good(body="오름은 500곳이 넘어."), "AI 답이 규칙에 맞지 않았어요"),  # 새 숫자
        (good(tip="여기 명소에 가 보자"), "AI 답이 규칙에 맞지 않았어요"),  # 금지어
        (good(tip="제주를 여행할 때 오름을 봐!"), "AI 답이 규칙에 맞지 않았어요"),  # 관광 안내
        (good(title="가" * 40), "AI 답이 규칙에 맞지 않았어요"),  # 너무 김
        (lambda p: "JSON 아님", "AI 답이 규칙에 맞지 않았어요"),
        (lambda p: json.dumps({"title": "제목"}), "AI 답이 규칙에 맞지 않았어요"),  # 칸 빠짐
    ],
)
def test_bad_reply_falls_back(call, reason):
    r = helper.helper(BODY, call)
    assert r["mode"] == "rule" and r["reason"] == reason and r["body"].startswith("제주에는 오름")


def test_error_or_timeout_falls_back():
    def boom(prompt):
        raise TimeoutError("느려요")

    r = helper.helper(BODY, boom)
    assert r["mode"] == "rule" and r["reason"] == "Gemini 오류 (TimeoutError)"


def test_input_is_trimmed_and_checked():
    big = {"kind": "note", "mascot": "x" * 99, "topic": "t" * 99, "facts": ["a" * 999] * 9}
    kind, mascot, topic, facts = helper.clean(big)
    assert len(mascot) == 20 and len(topic) == 40 and len(facts) == helper.MAX_FACTS and len(facts[0]) == helper.MAX_FACT
    with pytest.raises(ValueError):
        helper.clean({"kind": "chat", "facts": ["a"]})
    with pytest.raises(ValueError):
        helper.clean({"kind": "note", "facts": []})


def test_system_prompt_is_short():
    assert len(helper.SYSTEM.split()) < 120


def test_route_without_key():
    client = TestClient(main.app)
    main.settings.gemini_api_key = ""
    r = client.post("/ai/helper", json=BODY)
    assert r.status_code == 200 and r.json()["mode"] == "rule"
    assert client.post("/ai/helper", json={**BODY, "kind": "chat"}).status_code == 400


def test_removed_ai_routes_return_not_found():
    client = TestClient(main.app)
    assert client.post("/ai/ask", json={"question": "제주 날씨"}).status_code == 404
    assert client.post("/ai/polish", json={"age": "g12", "items": []}).status_code == 404


def test_cors_allows_emulator_web():
    """앱(에뮬레이터) 안에서 연 웹 화면(http://10.0.2.2:3100)이 서버를 부를 수 있어요."""
    client = TestClient(main.app)
    r = client.get("/health", headers={"Origin": "http://10.0.2.2:3100"})
    assert r.headers.get("access-control-allow-origin") == "http://10.0.2.2:3100"
    r = client.get("/health", headers={"Origin": "http://evil.example"})
    assert "access-control-allow-origin" not in r.headers
