"""Redis-backed adult sessions. Only a hash of each bearer token is stored."""

import hashlib
import json
import secrets

from fastapi import HTTPException, Request

from config import settings
from services import classroom

SESSION_TTL = 12 * 60 * 60
SESSION_PREFIX = "auth:session:"
SESSION_ROLES = {"teacher", "guardian", "admin"}

# 로그인 시도 횟수 제한(무차별 대입 방지). 15분 안에 10번 틀리면, 그 시간이 끝날 때까지
# 맞는 비밀번호를 보내도 비밀번호를 보기 "전"에 먼저 막습니다(실패 횟수만 셈 — 성공은 절대 세지 않아
# 같은 학급 코드로 여러 사람이 동시에 정상 로그인해도 잘못 막히지 않습니다).
# Redis 를 쓸 수 없으면 횟수 제한만 건너뛰고(fail-open), 비밀번호 확인 자체는 그대로 막힙니다(fail-closed).
LOGIN_ATTEMPT_LIMIT = 10
LOGIN_ATTEMPT_WINDOW = 15 * 60
ATTEMPT_PREFIX = "auth:attempts:"


def _attempt_key(scope: str, identifier: str) -> str:
    return f"{ATTEMPT_PREFIX}{scope}:{hashlib.sha256(identifier.encode()).hexdigest()}"


def login_blocked(scope: str, identifier: str) -> bool:
    """이번 요청의 비밀번호를 보기 전에, 이미 너무 많이 틀려서 막아야 하는지 확인합니다."""
    try:
        count = int(_redis()._cmd("GET", _attempt_key(scope, identifier)) or 0)
    except RuntimeError:
        return False
    return count >= LOGIN_ATTEMPT_LIMIT


def register_login_failure(scope: str, identifier: str) -> None:
    """로그인이 틀렸을 때만 하나 셉니다(성공은 세지 않음)."""
    try:
        key = _attempt_key(scope, identifier)
        count = int(_redis()._cmd("INCR", key) or 0)
        if count == 1:
            _redis()._cmd("EXPIRE", key, LOGIN_ATTEMPT_WINDOW)
    except RuntimeError:
        return


def clear_login_failures(scope: str, identifier: str) -> None:
    try:
        _redis()._cmd("DEL", _attempt_key(scope, identifier))
    except RuntimeError:
        return


def _redis():
    return classroom.redis_store()


def _session_key(token: str) -> str:
    return SESSION_PREFIX + hashlib.sha256(token.encode()).hexdigest()


def issue_session(identity: dict) -> str:
    if identity.get("role") not in SESSION_ROLES:
        raise ValueError("유효하지 않은 역할입니다.")
    token = secrets.token_urlsafe(32)
    result = _redis()._cmd("SET", _session_key(token), json.dumps(identity, ensure_ascii=False), "EX", SESSION_TTL)
    if result != "OK":
        raise RuntimeError("세션을 저장하지 못했습니다.")
    return token


def load_session(token: str) -> dict | None:
    if not token:
        return None
    raw = _redis()._cmd("GET", _session_key(token))
    if not raw:
        return None
    try:
        value = json.loads(raw)
    except (TypeError, json.JSONDecodeError):
        return None
    return value if isinstance(value, dict) and value.get("role") in SESSION_ROLES else None


def revoke_session(token: str) -> None:
    if token:
        _redis()._cmd("DEL", _session_key(token))


def token_from_request(request: Request) -> str:
    authorization = request.headers.get("authorization", "")
    if authorization.lower().startswith("bearer "):
        return authorization[7:].strip()
    return request.cookies.get("jll_session", "")


def require_session(request: Request, allowed_roles: set[str] | None = None) -> dict:
    try:
        session = load_session(token_from_request(request))
    except RuntimeError as error:
        raise HTTPException(status_code=503, detail="인증 저장소를 사용할 수 없습니다.") from error
    if not session:
        raise HTTPException(status_code=401, detail="로그인이 필요합니다.")
    if allowed_roles and session["role"] not in allowed_roles:
        raise HTTPException(status_code=403, detail="이 작업을 할 권한이 없습니다.")
    return session


def teacher_identity(code: str, teacher_key: str) -> dict:
    result = classroom.verify_teacher(code, teacher_key)
    return {"role": "teacher", "user_id": f"teacher:{result['code']}", "class_code": result["code"], "display_name": "선생님"}


def guardian_identity(code: str, nickname: str, invite: str) -> dict:
    result = classroom.verify_guardian(code, nickname, invite)
    return {
        "role": "guardian",
        "user_id": f"guardian:{result['code']}:{result['nickname']}",
        "class_code": result["code"],
        "nickname": result["nickname"],
        "display_name": result["nickname"],
    }


def admin_identity(secret: str) -> dict:
    expected = settings.board_admin_secret
    if not expected:
        raise RuntimeError("관리자 인증 설정이 없습니다.")
    if not secrets.compare_digest(secret or "", expected):
        raise PermissionError("관리자 인증 정보가 맞지 않습니다.")
    return {"role": "admin", "user_id": "admin", "display_name": "운영팀"}
