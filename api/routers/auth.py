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


@router.post("/teacher")
def teacher(body: TeacherLogin, request: Request, response: Response, x_session_client: str = Header(default="")):
    try:
        identity = auth.teacher_identity(body.code, body.teacher_key)
        return _start_session(identity, request, response, x_session_client)
    except (classroom.ClassError, LookupError, PermissionError, RuntimeError) as error:
        _login_error(error)


@router.post("/guardian")
def guardian(body: GuardianLogin, request: Request, response: Response, x_session_client: str = Header(default="")):
    try:
        identity = auth.guardian_identity(body.code, body.nickname, body.invite)
        return _start_session(identity, request, response, x_session_client)
    except (classroom.ClassError, LookupError, PermissionError, RuntimeError) as error:
        _login_error(error)


@router.post("/admin")
def admin(body: AdminLogin, request: Request, response: Response, x_session_client: str = Header(default="")):
    try:
        identity = auth.admin_identity(body.secret)
        return _start_session(identity, request, response, x_session_client)
    except (LookupError, PermissionError, RuntimeError) as error:
        _login_error(error)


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
