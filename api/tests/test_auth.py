from concurrent.futures import ThreadPoolExecutor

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
        if command == "INCR":
            self.values[key] = str(int(self.values.get(key, "0")) + 1)
            return int(self.values[key])
        if command == "EXPIRE":
            return 1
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


def test_login_blocked_rejects_even_correct_password_until_window_clears(auth_store, monkeypatch):
    made, _invite = auth_store
    monkeypatch.setattr(auth, "LOGIN_ATTEMPT_LIMIT", 3)
    client = TestClient(main.app)
    for _ in range(3):
        assert client.post("/auth/teacher", json={"code": made["code"], "teacher_key": "wrong"}).status_code == 401
    blocked_wrong = client.post("/auth/teacher", json={"code": made["code"], "teacher_key": "wrong"})
    assert blocked_wrong.status_code == 429
    # 막힌 동안은 "맞는" 열쇠를 보내도 비밀번호를 보기 전에 먼저 막아야 함(이번 수정의 핵심)
    blocked_correct = client.post("/auth/teacher", json={"code": made["code"], "teacher_key": made["teacher_key"]})
    assert blocked_correct.status_code == 429
    other_class = classroom.create_class("다른 교실")
    other_class_ok = client.post("/auth/teacher", json={"code": other_class["code"], "teacher_key": "wrong"})
    assert other_class_ok.status_code == 401  # 다른 학급 코드는 횟수를 따로 셈(한 코드 공격이 다른 반을 막지 않음)


def test_login_unblocks_after_window_expires(auth_store, monkeypatch):
    made, _invite = auth_store
    monkeypatch.setattr(auth, "LOGIN_ATTEMPT_LIMIT", 2)
    client = TestClient(main.app)
    for _ in range(2):
        assert client.post("/auth/teacher", json={"code": made["code"], "teacher_key": "wrong"}).status_code == 401
    assert client.post("/auth/teacher", json={"code": made["code"], "teacher_key": made["teacher_key"]}).status_code == 429
    store = auth._redis()  # 시간이 지나 창이 끝난 상황을 흉내냄(시도 기록 키를 직접 지움)
    for key in [k for k in store.values if k.startswith(auth.ATTEMPT_PREFIX)]:
        del store.values[key]
    recovered = client.post("/auth/teacher", json={"code": made["code"], "teacher_key": made["teacher_key"]})
    assert recovered.status_code == 200


def test_admin_rate_limit_blocks_through_correct_secret_then_recovers_after_expiry(monkeypatch):
    monkeypatch.setattr(main.settings, "board_admin_secret", "test-admin-secret")
    monkeypatch.setattr(auth, "LOGIN_ATTEMPT_LIMIT", 2)
    redis = {}

    class R:
        def _cmd(self, *a):
            command, key = a[0], a[1]
            if command == "INCR":
                redis[key] = str(int(redis.get(key, "0")) + 1)
                return int(redis[key])
            if command == "EXPIRE":
                return 1
            if command == "DEL":
                return int(redis.pop(key, None) is not None)
            if command == "SET":
                redis[key] = a[2]
                return "OK"
            if command == "GET":
                return redis.get(key)
            raise AssertionError(command)

    monkeypatch.setattr(auth, "_redis", lambda: R())
    client = TestClient(main.app)
    assert client.post("/auth/admin", json={"secret": "wrong"}).status_code == 401
    assert client.post("/auth/admin", json={"secret": "wrong"}).status_code == 401
    # 막힌 상태에서는 맞는 비밀값도 429(비밀번호 비교 전에 먼저 막음)
    assert client.post("/auth/admin", json={"secret": "test-admin-secret"}).status_code == 429
    redis.clear()  # 시간이 지난 것처럼 꾸밈
    assert client.post("/auth/admin", json={"secret": "test-admin-secret"}).status_code == 200
    assert not any(key.startswith(auth.ATTEMPT_PREFIX) for key in redis)  # 성공하면 시도 기록을 지움


def test_rate_limit_fails_open_when_redis_unavailable(auth_store, monkeypatch):
    made, _invite = auth_store
    monkeypatch.setattr(auth, "_redis", lambda: (_ for _ in ()).throw(RuntimeError("unavailable")))
    client = TestClient(main.app)
    # 시도 횟수를 셀 저장소가 없으니 횟수 제한은 건너뛰지만(=429 로 막지 못함), 비밀번호 확인 자체는 평소처럼 돎
    for _ in range(12):
        assert client.post("/auth/teacher", json={"code": made["code"], "teacher_key": "wrong"}).status_code == 401
    # 로그인 자체(세션 저장)는 Redis 가 있어야 해서, 맞는 열쇠라도 503(열어 주지 않음)
    assert client.post("/auth/teacher", json={"code": made["code"], "teacher_key": made["teacher_key"]}).status_code == 503


def test_concurrent_correct_logins_are_never_falsely_blocked(auth_store):
    made, _invite = auth_store
    client = TestClient(main.app)

    def attempt(_):
        return client.post("/auth/teacher", json={"code": made["code"], "teacher_key": made["teacher_key"]}).status_code

    with ThreadPoolExecutor(max_workers=8) as pool:
        results = list(pool.map(attempt, range(8)))
    assert all(status == 200 for status in results)  # 성공은 절대 횟수로 세지 않으니 동시에 와도 막히면 안 됨


def test_concurrent_wrong_logins_eventually_get_blocked(auth_store, monkeypatch):
    made, _invite = auth_store
    monkeypatch.setattr(auth, "LOGIN_ATTEMPT_LIMIT", 5)
    client = TestClient(main.app)

    def attempt(_):
        return client.post("/auth/teacher", json={"code": made["code"], "teacher_key": "wrong"}).status_code

    with ThreadPoolExecutor(max_workers=8) as pool:
        results = list(pool.map(attempt, range(20)))
    assert 429 in results  # 동시에 몰려와도 한도를 넘으면 결국 막아야 함
    assert 401 in results
