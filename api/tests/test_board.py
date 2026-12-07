import json

import pytest
from fastapi.testclient import TestClient

import main
from services import auth, classroom


class FakeRedis:
    def __init__(self):
        self.strings = {}
        self.hashes = {}
        self.sets = {}

    def _cmd(self, *args):
        command, key = args[0], args[1]
        if command == "GET":
            return self.strings.get(key)
        if command == "SET":
            self.strings[key] = args[2]
            return "OK"
        if command == "DEL":
            removed = self.strings.pop(key, None) is not None
            removed = self.hashes.pop(key, None) is not None or removed
            removed = self.sets.pop(key, None) is not None or removed
            return int(removed)
        if command == "HGETALL":
            return [item for pair in self.hashes.get(key, {}).items() for item in pair]
        if command == "HGET":
            return self.hashes.get(key, {}).get(args[2])
        if command == "HSET":
            target = self.hashes.setdefault(key, {})
            created = args[2] not in target
            target[args[2]] = args[3]
            return int(created)
        if command == "HDEL":
            return int(self.hashes.get(key, {}).pop(args[2], None) is not None)
        if command == "SISMEMBER":
            return int(args[2] in self.sets.get(key, set()))
        if command == "SADD":
            target = self.sets.setdefault(key, set())
            created = args[2] not in target
            target.add(args[2])
            return int(created)
        if command == "SREM":
            return int(args[2] in self.sets.get(key, set()) and not self.sets[key].remove(args[2]))
        raise AssertionError(f"Unexpected Redis command: {command}")


@pytest.fixture
def board_client(monkeypatch):
    redis = FakeRedis()
    monkeypatch.setattr(classroom, "redis_store", lambda: redis)
    tokens = {
        role: auth.issue_session({"role": role, "user_id": f"{role}:test", "display_name": role})
        for role in ("teacher", "guardian", "admin")
    }

    def client(role=None):
        headers = {"Authorization": f"Bearer {tokens[role]}"} if role else {}
        return TestClient(main.app), headers

    return client


def test_board_requires_session_and_restricts_admin_routes(board_client):
    client, _ = board_client()
    assert client.get("/board/posts").status_code == 401
    teacher, headers = board_client("teacher")
    assert teacher.post("/board/admin/posts/nope/status", headers=headers, json={"status": "done"}).status_code == 403


def test_private_posts_and_author_names_are_access_controlled(board_client):
    teacher, teacher_headers = board_client("teacher")
    guardian, guardian_headers = board_client("guardian")
    admin, admin_headers = board_client("admin")
    public = teacher.post(
        "/board/posts", headers=teacher_headers,
        json={"title": "바람 자료 제안", "body": "바람 표를 추가해 주세요.", "category": "feature", "visibility": "public"},
    ).json()
    private = guardian.post(
        "/board/posts", headers=guardian_headers,
        json={"title": "개인 문의", "body": "운영팀에만 보여요.", "category": "other", "visibility": "private"},
    ).json()
    page = teacher.get("/board/posts", headers=teacher_headers).json()
    assert [item["id"] for item in page["items"]] == [public["id"]]
    assert "author_id" not in page["items"][0]
    assert teacher.get(f"/board/posts/{private['id']}", headers=teacher_headers).status_code == 404
    assert guardian.get(f"/board/posts/{private['id']}", headers=guardian_headers).status_code == 200
    assert len(admin.get("/board/posts", headers=admin_headers).json()["items"]) == 2
    assert "author_id" in admin.get("/board/posts", headers=admin_headers).json()["items"][0]


def test_filtered_keyset_pagination_has_no_duplicates(board_client):
    teacher, headers = board_client("teacher")
    expected = set()
    for index in range(25):
        title = f"바람 제안 {index}" if index % 2 == 0 else f"다른 주제 {index}"
        category = "feature" if index % 3 else "bug"
        result = teacher.post(
            "/board/posts", headers=headers,
            json={"title": title, "body": "풍력 관찰", "category": category, "visibility": "public"},
        ).json()
        if index % 2 == 0 and category == "feature":
            expected.add(result["id"])
    found, cursor = [], ""
    while True:
        page = teacher.get("/board/posts", headers=headers, params={"q": "바람", "category": "feature", "limit": 4, "cursor": cursor}).json()
        found.extend(item["id"] for item in page["items"])
        cursor = page["next_cursor"]
        if not cursor:
            break
    assert set(found) == expected
    assert len(found) == len(set(found))
    assert teacher.get("/board/posts", headers=headers, params={"limit": 51}).status_code == 422
    assert teacher.get("/board/posts", headers=headers, params={"q": "다른", "cursor": cursor or "bad"}).status_code in (400, 422)


def test_comments_likes_admin_controls_and_self_block(board_client):
    teacher, teacher_headers = board_client("teacher")
    admin, admin_headers = board_client("admin")
    post = teacher.post(
        "/board/posts", headers=teacher_headers,
        json={"title": "오류", "body": "표시가 잘못돼요.", "category": "bug", "visibility": "public"},
    ).json()
    comment = teacher.post(f"/board/posts/{post['id']}/comments", headers=teacher_headers, json={"body": "확인 부탁해요."}).json()
    reply = teacher.post(
        f"/board/posts/{post['id']}/comments", headers=teacher_headers,
        json={"body": "추가 설명입니다.", "parent_id": comment["id"]},
    ).json()
    assert reply["parent_id"] == comment["id"]
    like = teacher.post(f"/board/posts/{post['id']}/likes", headers=teacher_headers).json()
    assert like["likes_count"] == 1
    assert teacher.post(f"/board/posts/{post['id']}/likes", headers=teacher_headers).json()["likes_count"] == 1
    assert teacher.delete(f"/board/posts/{post['id']}/likes", headers=teacher_headers).json()["likes_count"] == 0
    assert admin.post(f"/board/admin/posts/{post['id']}/status", headers=admin_headers, json={"status": "planned"}).json()["status"] == "planned"
    official = admin.post(f"/board/admin/posts/{post['id']}/official-answer", headers=admin_headers, json={"body": "운영팀에서 확인했습니다."}).json()
    assert official["official"] and official["author_name"] == "제주 라이브랩 운영팀"
    assert admin.post(f"/board/admin/posts/{post['id']}/comments/{comment['id']}/hide", headers=admin_headers).status_code == 200
    assert len(teacher.get(f"/board/posts/{post['id']}/comments", headers=teacher_headers).json()["items"]) == 2
    assert admin.post(f"/board/admin/posts/{post['id']}/hide", headers=admin_headers).status_code == 200
    assert teacher.get(f"/board/posts/{post['id']}", headers=teacher_headers).status_code == 404
    assert admin.post(f"/board/admin/posts/{post['id']}/restore", headers=admin_headers).status_code == 200
    user_id = admin.get("/board/posts", headers=admin_headers).json()["items"][0]["author_id"]
    assert admin.post("/board/admin/users/block", headers=admin_headers, json={"user_id": "admin:test"}).status_code == 403
    assert admin.post("/board/admin/users/block", headers=admin_headers, json={"user_id": user_id}).status_code == 200
    assert teacher.post(f"/board/posts/{post['id']}/comments", headers=teacher_headers, json={"body": "다시 씁니다."}).status_code == 403
    assert admin.post("/board/admin/users/unblock", headers=admin_headers, json={"user_id": user_id}).status_code == 200
