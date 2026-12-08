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
            # SET key value [NX] — NX: 키가 없을 때만 설정
            opts = [a.upper() for a in args[3:] if isinstance(a, str)]
            if "NX" in opts and key in self.strings:
                return None
            self.strings[key] = args[2]
            return "OK"
        if command == "INCR":
            self.strings[key] = str(int(self.strings.get(key, "0")) + 1)
            return int(self.strings[key])
        if command == "EXPIRE":
            return 1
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


def test_official_answer_draft_requires_admin_and_falls_back_without_key(board_client, monkeypatch):
    teacher, teacher_headers = board_client("teacher")
    admin, admin_headers = board_client("admin")
    post = teacher.post(
        "/board/posts", headers=teacher_headers,
        json={"title": "밤하늘 지도가 안 보여요", "body": "별자리 탭을 누르면 하얗게 나와요.", "category": "bug", "visibility": "public"},
    ).json()
    url = f"/board/admin/posts/{post['id']}/official-answer/draft"
    assert teacher.post(url, headers=teacher_headers).status_code == 403
    import main
    monkeypatch.setattr(main.settings, "gemini_api_key", "")
    r = admin.post(url, headers=admin_headers)
    assert r.status_code == 200
    body = r.json()
    assert body["mode"] == "rule" and "밤하늘 지도가 안 보여요" in body["draft"]


def test_official_answer_draft_uses_ai_without_sending_identity(board_client, monkeypatch):
    from services import helper

    teacher, teacher_headers = board_client("teacher")
    admin, admin_headers = board_client("admin")
    post = teacher.post(
        "/board/posts", headers=teacher_headers,
        json={"title": "바람 표가 비어요", "body": "오늘 풍속이 숫자 없이 나와요.", "category": "bug", "visibility": "public"},
    ).json()
    calls = []

    def fake_call(prompt):
        calls.append(prompt)
        return json.dumps({"draft": "확인했습니다. 풍속 표시 문제를 살펴보고 안내드리겠습니다."}, ensure_ascii=False)

    monkeypatch.setattr(helper, "gemini_call", lambda *a, **k: fake_call)
    import main
    monkeypatch.setattr(main.settings, "gemini_api_key", "fake-key")
    r = admin.post(f"/board/admin/posts/{post['id']}/official-answer/draft", headers=admin_headers)
    assert r.status_code == 200
    body = r.json()
    assert body["mode"] == "ai" and "풍속 표시 문제" in body["draft"]
    assert len(calls) == 1
    assert "admin" not in calls[0] and "teacher" not in calls[0] and post["author_name"] not in calls[0]


def test_official_answer_draft_masks_phone_and_email_before_sending(board_client, monkeypatch):
    from services import helper

    teacher, teacher_headers = board_client("teacher")
    admin, admin_headers = board_client("admin")
    post = teacher.post(
        "/board/posts", headers=teacher_headers,
        json={
            "title": "연락 부탁드려요 010-1234-5678로 해주세요",
            "body": "급해요! test.user@example.com 으로도 답 주세요. 064-123-4567 로 전화도 괜찮아요.",
            "category": "other", "visibility": "public",
        },
    ).json()
    calls = []

    def fake_call(prompt):
        calls.append(prompt)
        return json.dumps({"draft": "확인했습니다. 담당자가 곧 안내드리겠습니다."}, ensure_ascii=False)

    monkeypatch.setattr(helper, "gemini_call", lambda *a, **k: fake_call)
    import main
    monkeypatch.setattr(main.settings, "gemini_api_key", "fake-key")
    r = admin.post(f"/board/admin/posts/{post['id']}/official-answer/draft", headers=admin_headers)
    assert r.status_code == 200 and r.json()["mode"] == "ai"
    sent = calls[0]
    assert "010-1234-5678" not in sent and "test.user@example.com" not in sent and "064-123-4567" not in sent
    assert "[개인정보 가림]" in sent


def test_official_answer_draft_daily_limit(board_client, monkeypatch):
    from services import helper

    admin, admin_headers = board_client("admin")
    post = admin.post(
        "/board/posts", headers=admin_headers,
        json={"title": "문의", "body": "확인 부탁드립니다.", "category": "other", "visibility": "public"},
    ).json()

    def fake_call(prompt):
        return json.dumps({"draft": "운영팀이 확인하고 있어요."}, ensure_ascii=False)

    monkeypatch.setattr(helper, "gemini_call", lambda *a, **k: fake_call)
    import main
    monkeypatch.setattr(main.settings, "gemini_api_key", "fake-key")
    from services import board as board_service
    monkeypatch.setattr(board_service, "AI_DRAFT_DAILY_MAX", 2)
    url = f"/board/admin/posts/{post['id']}/official-answer/draft"
    assert admin.post(url, headers=admin_headers).json()["mode"] == "ai"
    assert admin.post(url, headers=admin_headers).json()["mode"] == "ai"
    assert admin.post(url, headers=admin_headers).status_code == 403


# ── 신규 기능 테스트 ───────────────────────────────────────────────

def test_public_notices_requires_no_session(board_client):
    """미로그인 접근으로 /board/notices 는 200 을 반환해야 합니다."""
    client, _ = board_client()
    r = client.get("/board/notices")
    assert r.status_code == 200
    assert isinstance(r.json(), list)


def test_public_notices_only_shows_official_pinned_public(board_client):
    """공식·공개·고정 게시글만 /board/notices 에 노출됩니다."""
    admin, admin_headers = board_client("admin")
    teacher, teacher_headers = board_client("teacher")

    # 일반 공개 게시글 — 노출 안 됨
    teacher.post("/board/posts", headers=teacher_headers,
        json={"title": "일반 게시글", "body": "내용", "category": "feature", "visibility": "public"})

    # 관리자 시드 등록
    r = admin.post("/board/admin/seed", headers=admin_headers)
    assert r.status_code == 200
    assert r.json()["seeded"] is True
    count = r.json()["count"]

    notices = admin.get("/board/notices").json()
    assert len(notices) == count
    for n in notices:
        assert n["official_post"] is True
        assert n["pinned"] is True
        # 개인정보 필드 없음
        assert "author_id" not in n
        assert "is_author" not in n
        assert "liked_by_me" not in n


def test_public_notices_excludes_hidden_and_private(board_client):
    """숨겨지거나 비공개인 공식 게시글은 /board/notices 에 노출되지 않습니다."""
    admin, admin_headers = board_client("admin")
    admin.post("/board/admin/seed", headers=admin_headers)

    notices_before = admin.get("/board/notices").json()
    assert len(notices_before) > 0
    first_id = notices_before[0]["id"]

    # 숨기기
    admin.post(f"/board/admin/posts/{first_id}/hide", headers=admin_headers)
    notices_after = admin.get("/board/notices").json()
    assert all(n["id"] != first_id for n in notices_after)

    # 복원
    admin.post(f"/board/admin/posts/{first_id}/restore", headers=admin_headers)
    assert any(n["id"] == first_id for n in admin.get("/board/notices").json())


def test_pin_requires_admin_and_updates_list_order(board_client):
    """관리자만 고정·해제할 수 있고, 고정 게시글은 목록 최상단에 옵니다."""
    teacher, teacher_headers = board_client("teacher")
    admin, admin_headers = board_client("admin")

    # 게시글 2개 작성 (교사)
    post1 = teacher.post("/board/posts", headers=teacher_headers,
        json={"title": "게시글 1", "body": "첫 번째", "category": "feature", "visibility": "public"}).json()
    post2 = teacher.post("/board/posts", headers=teacher_headers,
        json={"title": "게시글 2", "body": "두 번째", "category": "feature", "visibility": "public"}).json()

    # 비관리자 고정 시도 → 403
    assert teacher.post(f"/board/admin/posts/{post1['id']}/pin", headers=teacher_headers).status_code == 403

    # 관리자 고정
    pinned = admin.post(f"/board/admin/posts/{post1['id']}/pin", headers=admin_headers).json()
    assert pinned["pinned"] is True

    # 목록에서 고정 게시글이 첫 번째
    items = teacher.get("/board/posts", headers=teacher_headers).json()["items"]
    assert items[0]["id"] == post1["id"]
    assert items[0]["pinned"] is True
    assert items[1]["id"] == post2["id"]

    # 고정 해제
    unpinned = admin.post(f"/board/admin/posts/{post1['id']}/unpin", headers=admin_headers).json()
    assert unpinned["pinned"] is False
    items2 = teacher.get("/board/posts", headers=teacher_headers).json()["items"]
    # 최신순이므로 post2가 먼저
    assert items2[0]["id"] == post2["id"]


def test_seed_is_idempotent_no_duplicates(board_client):
    """초기 게시글 등록은 멱등합니다. 두 번 호출해도 게시글이 중복 생성되지 않습니다."""
    admin, admin_headers = board_client("admin")

    r1 = admin.post("/board/admin/seed", headers=admin_headers)
    assert r1.status_code == 200
    assert r1.json()["seeded"] is True
    count1 = r1.json()["count"]

    r2 = admin.post("/board/admin/seed", headers=admin_headers)
    assert r2.status_code == 200
    assert r2.json()["seeded"] is False

    # 목록에 중복 없음
    items = admin.get("/board/posts", headers=admin_headers).json()["items"]
    titles = [p["title"] for p in items]
    assert len(titles) == len(set(titles))
    # 처음 등록한 수와 동일
    assert len([p for p in items if p.get("official_post")]) == count1


def test_seed_requires_admin(board_client):
    """교사는 초기 게시글 시드를 실행할 수 없습니다."""
    teacher, teacher_headers = board_client("teacher")
    assert teacher.post("/board/admin/seed", headers=teacher_headers).status_code == 403


def test_pinned_badge_fields_present_in_post_list(board_client):
    """게시글 목록 응답에 pinned · official_post 필드가 포함됩니다."""
    admin, admin_headers = board_client("admin")
    admin.post("/board/admin/seed", headers=admin_headers)
    items = admin.get("/board/posts", headers=admin_headers).json()["items"]
    for item in items:
        assert "pinned" in item
        assert "official_post" in item


def test_existing_posts_without_pinned_field_are_compatible(board_client):
    """pinned 필드 없이 저장된 기존 게시글도 조회 시 오류 없이 반환됩니다."""
    import json as _json
    from services import board as board_svc, classroom as cls_svc

    admin, admin_headers = board_client("admin")
    teacher, teacher_headers = board_client("teacher")

    # 직접 Redis에 pinned 필드 없이 게시글 저장 (구 형식 시뮬레이션)
    old_post = {
        "id": "legacy001", "title": "구버전 게시글", "body": "pinned 없음",
        "category": "feature", "visibility": "public", "status": "received",
        "author_id": "teacher:test", "author_name": "선생님",
        "created_at": "2024-01-01T00:00:00+00:00", "updated_at": "2024-01-01T00:00:00+00:00",
        "likes_count": 0, "comments_count": 0, "hidden": False,
        # pinned, official_post 없음 — 구버전
    }
    from services import classroom as _cls
    _cls.redis_store()._cmd("HSET", board_svc.POSTS_KEY, "legacy001", _json.dumps(old_post, ensure_ascii=False))

    items = teacher.get("/board/posts", headers=teacher_headers).json()["items"]
    legacy = next((p for p in items if p["id"] == "legacy001"), None)
    assert legacy is not None
    assert legacy["pinned"] is False
    assert legacy["official_post"] is False
