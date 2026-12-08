"""Proposal board storage and access rules. Production data is kept in Upstash Redis."""

import base64
import hashlib
import json
import re
import uuid
from datetime import datetime, timezone

from services import classroom, helper

CATEGORIES = {"feature", "bug", "content", "other"}
STATUSES = {"received", "reviewing", "planned", "done", "declined"}
VISIBILITIES = {"public", "private"}
POSTS_KEY = "board:posts"
CATEGORY_LABEL = {"feature": "기능 제안", "bug": "오류 신고", "content": "콘텐츠 요청", "other": "기타"}
# 초기 공식 게시글 시드 버전 키 (Redis). 같은 버전이 이미 있으면 중복 생성하지 않습니다.
SEED_KEY = "board:seed_v2"

# 초기 공식 게시글 3개 — 운영팀이 /board/admin/seed 를 호출할 때만 등록됩니다.
OFFICIAL_SEED_POSTS = [
    {
        "title": "📋 제주 라이브랩 게시판 이용 안내",
        "body": (
            "제주 라이브랩 게시판에 오신 것을 환영합니다!\n\n"
            "이 게시판은 선생님과 보호자 여러분이 서비스 이용 중 불편한 점, 개선 아이디어, "
            "콘텐츠 요청을 남기는 공간입니다.\n\n"
            "■ 이용 규칙\n"
            "· 아이의 이름, 전화번호, 이메일 등 개인정보를 작성하지 마세요.\n"
            "· 욕설·비방·광고 게시글은 운영팀이 숨김 처리합니다.\n"
            "· 비공개 설정 시 작성자와 운영팀만 볼 수 있습니다.\n\n"
            "■ 답변 안내\n"
            "운영팀이 순서대로 확인하고 공식 답변을 등록합니다. 답변까지 며칠이 걸릴 수 있습니다.\n\n"
            "감사합니다. — 제주 라이브랩 운영팀"
        ),
        "category": "other",
    },
    {
        "title": "👩‍🏫 교사·보호자 서비스 이용 안내",
        "body": (
            "제주 라이브랩의 어른 메뉴를 이용하시는 분들께 안내드립니다.\n\n"
            "■ 선생님 계정\n"
            "· 학급 코드와 선생님 열쇠는 코드를 만든 브라우저에만 저장됩니다.\n"
            "· 선생님 열쇠를 잃어버리면 복구가 어려우니 안전하게 보관해 주세요.\n"
            "· 큰 화면 수업 모드에서는 오늘의 실제 제주 데이터가 함께 표시됩니다.\n\n"
            "■ 보호자 계정\n"
            "· 보호자 초대 코드는 선생님에게 받으세요.\n"
            "· 아이의 탐구 기록을 함께 볼 수 있습니다.\n\n"
            "■ 개인정보 원칙\n"
            "· 아이는 닉네임만 사용합니다. 실명·위치·기기 정보를 수집하지 않습니다.\n"
            "· 아이 기록은 AI에 전달되지 않습니다.\n\n"
            "— 제주 라이브랩 운영팀"
        ),
        "category": "other",
    },
    {
        "title": "🤖 AI 답변 초안 및 운영팀 검토 절차 안내",
        "body": (
            "운영팀이 게시글에 공식 답변을 등록하는 절차를 안내드립니다.\n\n"
            "■ AI 답변 초안(Gemini)\n"
            "· 운영팀이 'Gemini 초안 생성' 버튼을 누르면 AI가 답변 초안을 작성합니다.\n"
            "· 초안은 게시글의 제목과 내용만 참고하며, 작성자 정보는 AI에 전달되지 않습니다.\n"
            "· 전화번호·이메일 등 개인정보는 AI로 전달되기 전에 자동으로 가려집니다.\n\n"
            "■ 운영팀 검토\n"
            "· AI 초안을 그대로 등록하지 않습니다. 운영팀이 반드시 내용을 확인하고 수정합니다.\n"
            "· 사실과 다르거나 약속하기 어려운 내용은 운영팀이 삭제하거나 수정합니다.\n"
            "· 최종 공식 답변만 게시글에 표시됩니다.\n\n"
            "■ 일일 사용 한도\n"
            "AI 초안 생성은 하루 30회로 제한됩니다. 한도 초과 시 운영팀이 직접 작성합니다.\n\n"
            "— 제주 라이브랩 운영팀"
        ),
        "category": "other",
    },
]

# 운영자가 요청할 때만 쓰는 공식 답변 초안 도우미(CLAUDE.md 3장: 사실만, 숫자는 문의에 있는 것만)
AI_DRAFT_SYSTEM = (
    "너는 제주 라이브랩 운영팀 담당자의 답변 초안을 돕는 도우미야. 아래 '문의'만 보고 정중하고 짧은 한국어 답변 초안을 써. "
    "문의에 없는 사실 · 숫자 · 일정 · 약속을 새로 만들지 마. 이 글은 운영팀이 검토하고 고쳐서 등록할 초안임을 알고 자연스럽게 써. "
    "광고 · 할인 · 구매 권유, 외부 링크, 개인정보 요청은 쓰지 마. "
    '답은 JSON 하나만: {"draft": "400자 이내 답변 초안"}'
)
AI_DRAFT_LIMIT = 400
AI_DRAFT_DAILY_MAX = 30

# Gemini 로 보내기 전에 문의 제목·내용에서 가리는 개인정보 패턴(전화번호 · 이메일). 저장된 글 자체는 바꾸지 않습니다.
PII_PATTERNS = (
    # \b 는 한글도 '단어 글자'로 보여 숫자 바로 뒤에 한글 조사가 붙으면 못 끊어서, 숫자 앞뒤인지만 봅니다.
    re.compile(r"(?<!\d)01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}(?!\d)"),  # 휴대전화
    re.compile(r"(?<!\d)0\d{1,3}[-.]\d{3,4}[-.]\d{4}(?!\d)"),  # 지역번호 유선전화 · 안심번호(하이픈 · 점 필수)
    re.compile(r"[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}"),  # 이메일
)


def _mask_pii(text: str) -> str:
    for pattern in PII_PATTERNS:
        text = pattern.sub("[개인정보 가림]", text)
    return text


def _redis():
    return classroom.redis_store()


def _now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="microseconds")


def _hash(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def _blocked(session: dict) -> bool:
    return bool(_redis()._cmd("GET", f"board:block:{_hash(session['user_id'])}"))


def _allow_write(session: dict) -> None:
    if session["role"] != "admin" and _blocked(session):
        raise PermissionError("게시판 작성이 제한되었습니다.")


def _load_post(post_id: str) -> dict:
    raw = _redis()._cmd("HGET", POSTS_KEY, post_id)
    if not raw:
        raise LookupError("게시글을 찾을 수 없습니다.")
    try:
        post = json.loads(raw)
    except (TypeError, json.JSONDecodeError) as error:
        raise RuntimeError("게시글 저장 자료를 읽을 수 없습니다.") from error
    if not isinstance(post, dict):
        raise RuntimeError("게시글 저장 자료가 올바르지 않습니다.")
    return post


def _is_public_notice(post: dict) -> bool:
    """미로그인 접근 허용 조건: 공식 게시글 + 공개 + 고정 + 숨김 아님."""
    return (
        bool(post.get("official_post"))
        and bool(post.get("pinned"))
        and post.get("visibility") == "public"
        and not post.get("hidden")
    )


def _can_view(post: dict, session: dict) -> bool:
    return session["role"] == "admin" or (
        not post.get("hidden") and (post["visibility"] == "public" or post["author_id"] == session["user_id"])
    )


def _public_post(post: dict, session: dict) -> dict:
    result = {k: v for k, v in post.items() if k != "author_id"}
    result["is_author"] = post["author_id"] == session["user_id"]
    result.setdefault("pinned", False)
    result.setdefault("official_post", False)
    if session["role"] == "admin":
        result["author_id"] = post["author_id"]
    result["liked_by_me"] = bool(_redis()._cmd("SISMEMBER", f"board:likes:{post['id']}", session["user_id"]))
    return result


def _safe_notice(post: dict) -> dict:
    """미로그인용 공개 공지 — 개인정보·내부 식별자 제거."""
    return {
        "id": post["id"],
        "title": post["title"],
        "body": post["body"],
        "category": post["category"],
        "author_name": post["author_name"],
        "created_at": post["created_at"],
        "updated_at": post["updated_at"],
        "likes_count": post.get("likes_count", 0),
        "comments_count": post.get("comments_count", 0),
        "pinned": True,
        "official_post": True,
        "visibility": "public",
    }


def _public_comment(comment: dict, session: dict) -> dict:
    result = {k: v for k, v in comment.items() if k != "author_id"}
    result["is_author"] = comment["author_id"] == session["user_id"]
    if session["role"] == "admin":
        result["author_id"] = comment["author_id"]
    return result


def _author(session: dict) -> str:
    if session["role"] == "admin":
        return "제주 라이브랩 운영팀"
    return session.get("nickname") or "선생님"


def create_post(session: dict, title: str, body: str, category: str, visibility: str) -> dict:
    _allow_write(session)
    title, body = title.strip(), body.strip()
    if not 1 <= len(title) <= 100 or not 1 <= len(body) <= 3000:
        raise ValueError("제목은 1~100자, 내용은 1~3000자로 적어 주세요.")
    if category not in CATEGORIES or visibility not in VISIBILITIES:
        raise ValueError("분류 또는 공개 설정이 올바르지 않습니다.")
    post_id, now = uuid.uuid4().hex, _now()
    post = {
        "id": post_id, "title": title, "body": body, "category": category, "visibility": visibility,
        "status": "received", "author_id": session["user_id"], "author_name": _author(session),
        "created_at": now, "updated_at": now, "likes_count": 0, "comments_count": 0,
        "hidden": False, "pinned": False, "official_post": False,
    }
    _redis()._cmd("HSET", POSTS_KEY, post_id, json.dumps(post, ensure_ascii=False))
    return _public_post(post, session)


def list_posts(session: dict, *, query: str = "", category: str = "", status: str = "", visibility: str = "", limit: int = 20, cursor: str = "") -> dict:
    if not 1 <= limit <= 50:
        raise ValueError("한 번에 1~50개까지 불러올 수 있습니다.")
    if category and category not in CATEGORIES:
        raise ValueError("분류가 올바르지 않습니다.")
    if status and status not in STATUSES:
        raise ValueError("상태가 올바르지 않습니다.")
    if visibility and visibility not in VISIBILITIES:
        raise ValueError("공개 설정이 올바르지 않습니다.")
    query = query.strip().casefold()[:100]
    filters = json.dumps([query, category, status, visibility, session["user_id"]], ensure_ascii=False, separators=(",", ":"))
    filter_hash = _hash(filters)
    after = None
    if cursor:
        try:
            data = json.loads(base64.urlsafe_b64decode(cursor + "=" * (-len(cursor) % 4)))
            if data["filter"] != filter_hash:
                raise ValueError
            after = (data["created_at"], data["id"])
        except (ValueError, KeyError, TypeError, json.JSONDecodeError) as error:
            raise ValueError("페이지 커서가 올바르지 않거나 검색 조건이 바뀌었습니다.") from error

    raw = _redis()._cmd("HGETALL", POSTS_KEY) or []
    posts = []
    for index in range(0, len(raw) - 1, 2):
        try:
            post = json.loads(raw[index + 1])
        except (TypeError, json.JSONDecodeError):
            continue
        if not isinstance(post, dict) or not _can_view(post, session):
            continue
        if category and post["category"] != category or status and post["status"] != status:
            continue
        if visibility and post["visibility"] != visibility:
            continue
        if query and query not in f"{post['title']} {post['body']}".casefold():
            continue
        sort_key = (post["created_at"], post["id"])
        if after and sort_key >= after:
            continue
        posts.append(post)
    # 고정 게시글을 최상단에 배치하고, 나머지는 최신순
    posts.sort(key=lambda p: (not p.get("pinned", False), p["created_at"], p["id"]), reverse=False)
    posts.sort(key=lambda p: (not p.get("pinned", False),))
    # pinned 먼저(False=0 < True=1 이므로 역순), 나머지 최신순
    pinned_posts = [p for p in posts if p.get("pinned")]
    normal_posts = sorted([p for p in posts if not p.get("pinned")], key=lambda p: (p["created_at"], p["id"]), reverse=True)
    posts = pinned_posts + normal_posts

    # 커서 페이지네이션 적용 (고정 게시글 수를 고려한 offset 방식)
    # cursor는 normal_posts 기준으로 적용
    if after:
        normal_posts = [p for p in normal_posts if (p["created_at"], p["id"]) < after]
        posts = pinned_posts + normal_posts

    page = posts[: limit + 1]
    has_more = len(page) > limit
    items = [_public_post(post, session) for post in page[:limit]]
    next_cursor = ""
    if has_more and items:
        # 커서는 마지막 normal post 기준 (pinned는 항상 포함)
        last_normal = next((p for p in reversed(page[:limit]) if not p.get("pinned")), None)
        if last_normal:
            next_cursor = base64.urlsafe_b64encode(
                json.dumps({"filter": filter_hash, "created_at": last_normal["created_at"], "id": last_normal["id"]}, separators=(",", ":")).encode()
            ).decode().rstrip("=")
    return {"items": items, "next_cursor": next_cursor or None}


def list_public_notices() -> list[dict]:
    """미로그인 접근용. 공식·공개·고정·숨김 없음 게시글만 반환. 개인정보 필드 제거."""
    try:
        raw = _redis()._cmd("HGETALL", POSTS_KEY) or []
    except Exception:
        return []
    notices = []
    for index in range(0, len(raw) - 1, 2):
        try:
            post = json.loads(raw[index + 1])
        except (TypeError, json.JSONDecodeError):
            continue
        if isinstance(post, dict) and _is_public_notice(post):
            notices.append(_safe_notice(post))
    notices.sort(key=lambda p: p["created_at"])
    return notices


def get_post(session: dict, post_id: str) -> dict:
    post = _load_post(post_id)
    if not _can_view(post, session):
        raise LookupError("게시글을 찾을 수 없습니다.")
    return _public_post(post, session)


def update_post(session: dict, post_id: str, title: str, body: str, category: str, visibility: str) -> dict:
    _allow_write(session)
    post = _load_post(post_id)
    if session["role"] != "admin" and post["author_id"] != session["user_id"]:
        raise PermissionError("작성자만 수정할 수 있습니다.")
    if not 1 <= len(title.strip()) <= 100 or not 1 <= len(body.strip()) <= 3000:
        raise ValueError("제목은 1~100자, 내용은 1~3000자로 적어 주세요.")
    if category not in CATEGORIES or visibility not in VISIBILITIES:
        raise ValueError("분류 또는 공개 설정이 올바르지 않습니다.")
    post.update(title=title.strip(), body=body.strip(), category=category, visibility=visibility, updated_at=_now())
    _redis()._cmd("HSET", POSTS_KEY, post_id, json.dumps(post, ensure_ascii=False))
    return _public_post(post, session)


def delete_post(session: dict, post_id: str) -> dict:
    post = _load_post(post_id)
    if session["role"] != "admin" and post["author_id"] != session["user_id"]:
        raise PermissionError("작성자만 삭제할 수 있습니다.")
    _redis()._cmd("HDEL", POSTS_KEY, post_id)
    _redis()._cmd("DEL", f"board:comments:{post_id}", f"board:likes:{post_id}")
    return {"ok": True}


def list_comments(session: dict, post_id: str) -> list[dict]:
    post = _load_post(post_id)
    if not _can_view(post, session):
        raise LookupError("게시글을 찾을 수 없습니다.")
    raw = _redis()._cmd("HGETALL", f"board:comments:{post_id}") or []
    comments = []
    for index in range(0, len(raw) - 1, 2):
        try:
            comment = json.loads(raw[index + 1])
        except (TypeError, json.JSONDecodeError):
            continue
        if session["role"] == "admin" or not comment.get("hidden"):
            comments.append(_public_comment(comment, session))
    comments.sort(key=lambda item: (item["created_at"], item["id"]))
    return comments


def create_comment(session: dict, post_id: str, body: str, parent_id: str = "") -> dict:
    _allow_write(session)
    post = _load_post(post_id)
    if not _can_view(post, session):
        raise LookupError("게시글을 찾을 수 없습니다.")
    body = body.strip()
    if not 1 <= len(body) <= 1500:
        raise ValueError("댓글은 1~1500자로 적어 주세요.")
    if parent_id and not any(item["id"] == parent_id and not item.get("hidden") for item in list_comments(session, post_id)):
        raise LookupError("답글을 달 댓글을 찾을 수 없습니다.")
    comment = {
        "id": uuid.uuid4().hex, "post_id": post_id, "parent_id": parent_id or None, "body": body,
        "author_id": session["user_id"], "author_name": _author(session), "official": False,
        "created_at": _now(), "hidden": False,
    }
    _redis()._cmd("HSET", f"board:comments:{post_id}", comment["id"], json.dumps(comment, ensure_ascii=False))
    post["comments_count"] += 1
    post["updated_at"] = _now()
    _redis()._cmd("HSET", POSTS_KEY, post_id, json.dumps(post, ensure_ascii=False))
    return _public_comment(comment, session)


def like_post(session: dict, post_id: str, liked: bool) -> dict:
    _allow_write(session)
    post = _load_post(post_id)
    if not _can_view(post, session):
        raise LookupError("게시글을 찾을 수 없습니다.")
    key = f"board:likes:{post_id}"
    changed = _redis()._cmd("SADD" if liked else "SREM", key, session["user_id"])
    if changed:
        post["likes_count"] = max(0, post["likes_count"] + (1 if liked else -1))
        post["updated_at"] = _now()
        _redis()._cmd("HSET", POSTS_KEY, post_id, json.dumps(post, ensure_ascii=False))
    return {"liked": liked, "likes_count": post["likes_count"]}


def pin_post(session: dict, post_id: str, pinned: bool) -> dict:
    """고정/해제 — 관리자 전용."""
    _admin(session)
    post = _load_post(post_id)
    post.update(pinned=pinned, updated_at=_now())
    _redis()._cmd("HSET", POSTS_KEY, post_id, json.dumps(post, ensure_ascii=False))
    return _public_post(post, session)


def seed_official_posts(session: dict) -> dict:
    """초기 공식 게시글 등록 — 관리자 전용. SEED_KEY 가 이미 있으면 중복 생성하지 않습니다.
    Redis SETNX(SET … NX)로 원자적으로 중복 방지하여 동시 호출에도 안전합니다."""
    _admin(session)
    result = _redis()._cmd("SET", SEED_KEY, "1", "NX")
    if result != "OK":
        return {"seeded": False, "reason": "이미 초기 게시글이 등록되어 있습니다."}
    admin_session = {"role": "admin", "user_id": "admin:system", "display_name": "운영팀"}
    created_ids = []
    for seed in OFFICIAL_SEED_POSTS:
        post_id, now = uuid.uuid4().hex, _now()
        post = {
            "id": post_id,
            "title": seed["title"],
            "body": seed["body"],
            "category": seed["category"],
            "visibility": "public",
            "status": "done",
            "author_id": "admin:system",
            "author_name": "제주 라이브랩 운영팀",
            "created_at": now,
            "updated_at": now,
            "likes_count": 0,
            "comments_count": 0,
            "hidden": False,
            "pinned": True,
            "official_post": True,
        }
        _redis()._cmd("HSET", POSTS_KEY, post_id, json.dumps(post, ensure_ascii=False))
        created_ids.append(post_id)
    return {"seeded": True, "count": len(created_ids), "ids": created_ids}


def _admin(session: dict) -> None:
    if session["role"] != "admin":
        raise PermissionError("관리자 권한이 필요합니다.")


def set_status(session: dict, post_id: str, status: str) -> dict:
    _admin(session)
    if status not in STATUSES:
        raise ValueError("상태가 올바르지 않습니다.")
    post = _load_post(post_id)
    post.update(status=status, updated_at=_now())
    _redis()._cmd("HSET", POSTS_KEY, post_id, json.dumps(post, ensure_ascii=False))
    return _public_post(post, session)


def hide_post(session: dict, post_id: str, hidden: bool) -> dict:
    _admin(session)
    post = _load_post(post_id)
    post.update(hidden=hidden, updated_at=_now())
    _redis()._cmd("HSET", POSTS_KEY, post_id, json.dumps(post, ensure_ascii=False))
    return _public_post(post, session)


def hide_comment(session: dict, post_id: str, comment_id: str, hidden: bool) -> dict:
    _admin(session)
    key = f"board:comments:{post_id}"
    raw = _redis()._cmd("HGET", key, comment_id)
    if not raw:
        raise LookupError("댓글을 찾을 수 없습니다.")
    comment = json.loads(raw)
    comment["hidden"] = hidden
    _redis()._cmd("HSET", key, comment_id, json.dumps(comment, ensure_ascii=False))
    return _public_comment(comment, session)


def official_answer(session: dict, post_id: str, body: str) -> dict:
    _admin(session)
    body = body.strip()
    if not 1 <= len(body) <= 3000:
        raise ValueError("공식 답변은 1~3000자로 적어 주세요.")
    post = _load_post(post_id)
    if post["hidden"]:
        raise LookupError("게시글을 찾을 수 없습니다.")
    comment = {
        "id": uuid.uuid4().hex, "post_id": post_id, "parent_id": None, "body": body,
        "author_id": "admin", "author_name": "제주 라이브랩 운영팀", "official": True,
        "created_at": _now(), "hidden": False,
    }
    _redis()._cmd("HSET", f"board:comments:{post_id}", comment["id"], json.dumps(comment, ensure_ascii=False))
    post["comments_count"] += 1
    post["updated_at"] = _now()
    _redis()._cmd("HSET", POSTS_KEY, post_id, json.dumps(post, ensure_ascii=False))
    return {k: v for k, v in comment.items() if k != "author_id"}


def _ai_draft_quota_ok() -> bool:
    key = f"board:ai_draft:{datetime.now(timezone.utc).date().isoformat()}"
    count = int(_redis()._cmd("INCR", key) or 0)
    if count == 1:
        _redis()._cmd("EXPIRE", key, 90_000)
    return count <= AI_DRAFT_DAILY_MAX


def _rule_draft(post: dict) -> str:
    return f"문의하신 '{post['title']}' 내용을 확인했습니다. (운영팀이 자세한 안내를 이어서 적어 주세요.)"


def _check_ai_draft(reply: str, post: dict) -> str | None:
    match = re.search(r"\{.*\}", reply or "", re.S)
    if not match:
        return None
    try:
        data = json.loads(match.group(0))
    except json.JSONDecodeError:
        return None
    if not isinstance(data, dict):
        return None
    text = data.get("draft")
    if not isinstance(text, str) or not text.strip() or len(text.strip()) > AI_DRAFT_LIMIT:
        return None
    text = text.strip()
    if any(word in text for word in (*helper.BANNED, *helper.NO_TRIP)):
        return None
    allowed = set(helper.numbers(_mask_pii(f"{post['title']} {post['body']}")))
    if not set(helper.numbers(text)) <= allowed:
        return None
    return text


def draft_official_answer(session: dict, post_id: str, call=None) -> dict:
    """운영자가 요청할 때만 Gemini 초안 하나를 만듭니다. 바로 등록하지 않고 운영자가 고쳐서 등록합니다.
    문의 제목·내용·분류만 보내고, 작성자 식별값·닉네임·학급 코드는 보내지 않습니다."""
    _admin(session)
    post = _load_post(post_id)
    if not call:
        return {"mode": "rule", "reason": "키가 없어요", "draft": _rule_draft(post)}
    if not _ai_draft_quota_ok():
        raise PermissionError("오늘 AI 초안 생성 횟수를 모두 사용했습니다.")
    prompt = f"문의 분류: {CATEGORY_LABEL.get(post['category'], post['category'])}\n제목: {_mask_pii(post['title'])}\n내용: {_mask_pii(post['body'])}"
    try:
        reply = call(prompt)
    except Exception as error:  # 시간 초과 · 키 오류 · 한도 초과 → 정해진 문장(키 값은 찍지 않음)
        return {"mode": "rule", "reason": f"Gemini 오류 ({type(error).__name__})", "draft": _rule_draft(post)}
    draft = _check_ai_draft(reply, post)
    if not draft:
        return {"mode": "rule", "reason": "AI 답이 규칙에 맞지 않았어요", "draft": _rule_draft(post)}
    return {"mode": "ai", "reason": "", "draft": draft}


def restrict_user(session: dict, user_id: str, restricted: bool) -> dict:
    _admin(session)
    target = user_id.strip()
    if not target or len(target) > 200:
        raise ValueError("작성자 식별값이 올바르지 않습니다.")
    if target == session["user_id"]:
        raise PermissionError("관리자 본인의 작성 권한은 제한할 수 없습니다.")
    key = f"board:block:{_hash(target)}"
    if restricted:
        _redis()._cmd("SET", key, "1")
    else:
        _redis()._cmd("DEL", key)
    return {"ok": True, "restricted": restricted}
