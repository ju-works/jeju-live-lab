"""어른 로그인 및 서버 발급 세션."""

from fastapi import APIRouter, Header, HTTPException, Request, Response
from pydantic import BaseModel

from services import auth, classroom

router = APIRouter(prefix="/auth", tags=["인증"])
COOKIE = "jll_session"


class TeacherLogin(BaseModel):
    code: str
    teacher_key: str


class GuardianLogin(BaseModel):
    code: str
    nickname: str
    invite: str


class AdminLogin(BaseModel):
    secret: str


def _start_session(identity: dict, request: Request, response: Response, client: str) -> dict:
    try:
        token = auth.issue_session(identity)
    except RuntimeError as error:
        raise HTTPException(status_code=503, detail="인증 저장소를 사용할 수 없습니다.") from error
    response.set_cookie(
        COOKIE,
        token,
        max_age=auth.SESSION_TTL,
        httponly=True,
        secure=request.url.scheme == "https",
        samesite="none" if request.url.scheme == "https" else "lax",
        path="/",
    )
    result = {"ok": True, "role": identity["role"]}
    if client.lower() == "flutter":
        result["access_token"] = token
    return result


def _login_error(error: Exception):
    if isinstance(error, classroom.ClassError):
        raise HTTPException(status_code=400, detail=str(error)) from error
    if isinstance(error, (LookupError, PermissionError)):
        raise HTTPException(status_code=401, detail="인증 정보가 맞지 않습니다.") from error
    if isinstance(error, RuntimeError):
        raise HTTPException(status_code=503, detail="인증 서비스를 사용할 수 없습니다.") from error
    raise error


def _client_id(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "").split(",")[0].strip()
    return forwarded or (request.client.host if request.client else "unknown")


def _guarded(scope: str, identifier: str, attempt):
    """자격 증명을 보기 전에 먼저 막혔는지 확인합니다. 막혔으면 비밀번호가 맞아도 429 로 답합니다."""
    if auth.login_blocked(scope, identifier):
        raise HTTPException(status_code=429, detail="로그인 시도가 너무 많습니다. 잠시 후 다시 시도해 주세요.")
    try:
        identity = attempt()
    except RuntimeError as error:
        _login_error(error)  # 서비스 자체 문제는 시도 횟수에 넣지 않음
        return
    except (classroom.ClassError, LookupError, PermissionError) as error:
        auth.register_login_failure(scope, identifier)
        _login_error(error)
        return
    auth.clear_login_failures(scope, identifier)
    return identity


@router.post("/teacher")
def teacher(body: TeacherLogin, request: Request, response: Response, x_session_client: str = Header(default="")):
    identity = _guarded("teacher", f"{_client_id(request)}:{body.code}", lambda: auth.teacher_identity(body.code, body.teacher_key))
    return _start_session(identity, request, response, x_session_client)


@router.post("/guardian")
def guardian(body: GuardianLogin, request: Request, response: Response, x_session_client: str = Header(default="")):
    identity = _guarded("guardian", f"{_client_id(request)}:{body.code}", lambda: auth.guardian_identity(body.code, body.nickname, body.invite))
    return _start_session(identity, request, response, x_session_client)


@router.post("/admin")
def admin(body: AdminLogin, request: Request, response: Response, x_session_client: str = Header(default="")):
    identity = _guarded("admin", _client_id(request), lambda: auth.admin_identity(body.secret))
    return _start_session(identity, request, response, x_session_client)


@router.get("/me")
def me(request: Request):
    return auth.require_session(request)


@router.post("/logout")
def logout(request: Request, response: Response):
    token = auth.token_from_request(request)
    try:
        auth.revoke_session(token)
    except RuntimeError as error:
        raise HTTPException(status_code=503, detail="인증 저장소를 사용할 수 없습니다.") from error
    response.delete_cookie(COOKIE, path="/")
    return {"ok": True}
