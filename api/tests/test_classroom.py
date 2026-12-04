"""학급 코드 테스트. 실제 DB 대신 임시 폴더의 파일을 씁니다."""

import pytest
from fastapi.testclient import TestClient

import main
from services import classroom

ENTRY = {
    "date": "2026-12-01",
    "observed_at": "2026-12-01 10:00",
    "demo": True,
    "values": {"temp": 18.0, "wind": 1.0, "humidity": 70, "hallasan_temp": 6.3, "water_temp": 18.6, "moon_age": 22.2, "secret": 1},
    "sky": "cloudy",
    "feel": "cool",
    "note": "바람이 약했어요",
    "predict_wind": "more",
    "extra": "버려져요",
}


@pytest.fixture()
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(classroom, "DB_PATH", tmp_path / "classes.db")
    return TestClient(main.app)


def test_teacher_creates_and_child_submits(client):
    made = client.post("/class", json={"name": "3학년 2반"}).json()
    code, key = made["code"], made["teacher_key"]
    assert len(code) == 6 and not set(code) & set("01OIL")
    assert client.get(f"/class/{code.lower()}").json() == {"code": code, "name": "3학년 2반"}

    assert client.post(f"/class/{code}/diary", json={"nickname": "바람돌이", "entry": ENTRY}).status_code == 200
    # 같은 날 다시 내면 바뀜
    again = {**ENTRY, "note": "고쳐 씀"}
    client.post(f"/class/{code}/diary", json={"nickname": "바람돌이", "entry": again})

    got = client.get(f"/class/{code}/diary", headers={"X-Teacher-Key": key}).json()
    assert len(got["entries"]) == 1
    e = got["entries"][0]
    assert e["nickname"] == "바람돌이" and e["note"] == "고쳐 씀"
    assert "secret" not in e["values"] and "extra" not in e  # 필요한 칸만 저장


def test_teacher_key_required(client):
    code = client.post("/class", json={}).json()["code"]
    assert client.get(f"/class/{code}/diary").status_code == 403
    assert client.get(f"/class/{code}/diary", headers={"X-Teacher-Key": "wrong-key"}).status_code == 403


def test_bad_inputs(client):
    code = client.post("/class", json={}).json()["code"]
    assert client.get("/class/ZZZZ").status_code == 400
    assert client.get("/class/ABCDEF").status_code in (404, 200)
    for nick in ["", "아주아주아주긴닉네임입니다", "010-1234-5678", "kid@mail.com"]:
        assert client.post(f"/class/{code}/diary", json={"nickname": nick, "entry": ENTRY}).status_code == 400
    assert client.post(f"/class/{code}/diary", json={"nickname": "별", "entry": {**ENTRY, "date": "어제"}}).status_code == 400


def test_teacher_removes_entry(client):
    made = client.post("/class", json={}).json()
    code, key = made["code"], made["teacher_key"]
    client.post(f"/class/{code}/diary", json={"nickname": "별", "entry": ENTRY})
    assert client.delete(f"/class/{code}/diary/별/2026-12-01", headers={"X-Teacher-Key": key}).status_code == 200
    assert client.get(f"/class/{code}/diary", headers={"X-Teacher-Key": key}).json()["entries"] == []


def test_family_invite_shows_only_own_child(client):
    made = client.post("/class", json={"name": "2반"}).json()
    code, key = made["code"], made["teacher_key"]
    client.post(f"/class/{code}/diary", json={"nickname": "바람돌이", "entry": ENTRY})
    client.post(f"/class/{code}/diary", json={"nickname": "귤이", "entry": ENTRY})

    # 열쇠 없으면 초대 코드를 못 만들어요
    assert client.get(f"/class/{code}/family/바람돌이/invite").status_code == 403
    inv = client.get(f"/class/{code}/family/바람돌이/invite", headers={"X-Teacher-Key": key}).json()["invite"]
    assert len(inv) == 9 and inv[4] == "-"

    got = client.post(f"/class/{code}/family", json={"nickname": "바람돌이", "invite": inv.replace("-", "").lower()}).json()
    assert got["nickname"] == "바람돌이" and len(got["entries"]) == 1 and "nickname" not in got["entries"][0]
    # 같은 초대 코드로 다른 아이 기록은 못 봐요
    assert client.post(f"/class/{code}/family", json={"nickname": "귤이", "invite": inv}).status_code == 403
    assert client.post(f"/class/{code}/family", json={"nickname": "바람돌이", "invite": "AAAA-AAAA"}).status_code == 403


def test_class_vote_counts(client):
    code = client.post("/class", json={"name": "vote"}).json()["code"]
    assert client.post(f"/class/{code}/vote", json={"nickname": "kid1", "pick": "calm"}).status_code == 200
    client.post(f"/class/{code}/vote", json={"nickname": "kid1", "pick": "strong"})  # 바꾸면 덮어씀
    client.post(f"/class/{code}/vote", json={"nickname": "kid2", "pick": "strong"})
    r = client.get(f"/class/{code}/vote").json()
    assert r["counts"] == {"calm": 0, "mid": 0, "strong": 2} and r["total"] == 2
    assert "kid1" not in str(r)  # 이름 없이 숫자만
    assert client.post(f"/class/{code}/vote", json={"nickname": "kid3", "pick": "huge"}).status_code == 400
    assert client.get("/class/ZZZZZZ/vote").status_code == 404


def test_class_tree_counts_notes(client):
    code = client.post("/class", json={"name": "tree"}).json()["code"]
    assert client.get(f"/class/{code}/tree").json() == {"oranges": 0}
    for nick, date in [("kid1", "2026-12-03"), ("kid1", "2026-12-04"), ("kid2", "2026-12-04"), ("kid2", "2026-12-04")]:
        client.post(f"/class/{code}/diary", json={"nickname": nick, "entry": {"date": date}})
    r = client.get(f"/class/{code}/tree").json()
    assert r == {"oranges": 3}  # 같은 날 다시 내면 덮어써서 3
    assert "kid1" not in str(r)
    assert client.get("/class/ZZZZZZ/tree").status_code == 404


def test_praise_teacher_only_fixed_stickers(client):
    made = client.post("/class", json={"name": "praise"}).json()
    code, key = made["code"], made["teacher_key"]
    body = {"nickname": "kid1", "date": "2026-12-04", "sticker": "look"}
    assert client.post(f"/class/{code}/praise", json=body).status_code == 403  # 열쇠 없으면 못 붙여요
    h = {"X-Teacher-Key": key}
    assert client.post(f"/class/{code}/praise", json=body, headers=h).status_code == 200
    client.post(f"/class/{code}/praise", json=body, headers=h)
    client.post(f"/class/{code}/praise", json={**body, "sticker": "question"}, headers=h)
    assert client.post(f"/class/{code}/praise", json={**body, "sticker": "멋져"}, headers=h).status_code == 400
    r = client.get(f"/class/{code}/praise/kid1").json()
    assert r == {"stickers": {"look": 2, "question": 1, "idea": 0, "brave": 0}}
    assert client.get(f"/class/{code}/praise/kid2").json()["stickers"]["look"] == 0

