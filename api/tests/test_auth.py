import pytest
from fastapi import HTTPException, Request
from fastapi.testclient import TestClient

import main
from services import auth, classroom


class FakeRedis:
    def __init__(self):
        self.values = {}

    def _cmd(self, *args):
        command, key = args[0], args[1]
        if command == "SET":
            self.values[key] = args[2]
            return "OK"
        if command == "GET":
            return self.values.get(key)
        if command == "DEL":
            return int(self.values.pop(key, None) is not None)
        raise AssertionError(f"Unexpected Redis command: {command}")


@pytest.fixture
def auth_store(tmp_path, monkeypatch):
    database = tmp_path / "classes.db"
    monkeypatch.setattr(classroom, "_store", lambda path=None: classroom._Sqlite(database))
    redis = FakeRedis()
    monkeypatch.setattr(auth, "_redis", lambda: redis)
    made = classroom.create_class("바람 교실")
    invite = classroom.family_invite(made["code"], made["teacher_key"], "귤이")["invite"]
    return made, invite


def test_teacher_session_uses_verified_teacher_key_and_cookie(auth_store):
    made, _invite = auth_store
    client = TestClient(main.app)
    response = client.post("/auth/teacher", json={"code": made["code"], "teacher_key": made["teacher_key"]})
    assert response.status_code == 200 and response.json()["role"] == "teacher"
    assert "httponly" in response.headers["set-cookie"].lower()
    assert "access_token" not in response.json()
    assert client.get("/auth/me").json()["class_code"] == made["code"]


def test_guardian_session_requires_existing_invite(auth_store):
    made, invite = auth_store
    client = TestClient(main.app)
    wrong = client.post("/auth/guardian", json={"code": made["code"], "nickname": "귤이", "invite": "AAAA-AAAA"})
    assert wrong.status_code == 401
    response = client.post(
        "/auth/guardian",
        headers={"X-Session-Client": "flutter"},
        json={"code": made["code"], "nickname": "귤이", "invite": invite},
    )
    assert response.status_code == 200 and response.json()["access_token"]
    assert client.get("/auth/me", headers={"Authorization": f"Bearer {response.json()['access_token']}"}).json()["role"] == "guardian"


def test_admin_login_requires_configured_secret(monkeypatch, auth_store):
    monkeypatch.setattr(main.settings, "board_admin_secret", "")
    client = TestClient(main.app)
    assert client.post("/auth/admin", json={"secret": "not-configured"}).status_code == 503
    monkeypatch.setattr(main.settings, "board_admin_secret", "test-admin-secret")
    assert client.post("/auth/admin", json={"secret": "wrong"}).status_code == 401
    response = client.post("/auth/admin", json={"secret": "test-admin-secret"})
    assert response.status_code == 200 and response.json()["role"] == "admin"


def test_session_role_mismatch_is_forbidden(auth_store):
    made, _invite = auth_store
    token = auth.issue_session(auth.teacher_identity(made["code"], made["teacher_key"]))
    request = Request({"type": "http", "headers": [(b"authorization", f"Bearer {token}".encode())]})
    with pytest.raises(HTTPException) as exc:
        auth.require_session(request, {"admin"})
    assert exc.value.status_code == 403


def test_auth_fails_closed_without_redis(auth_store, monkeypatch):
    made, _invite = auth_store
    monkeypatch.setattr(auth, "_redis", lambda: (_ for _ in ()).throw(RuntimeError("unavailable")))
    response = TestClient(main.app).post("/auth/teacher", json={"code": made["code"], "teacher_key": made["teacher_key"]})
    assert response.status_code == 503
