"""보호자·교사용 제안 게시판 API."""

from fastapi import APIRouter, HTTPException, Query, Request
from pydantic import BaseModel

from config import settings
from services import auth, board, helper

router = APIRouter(prefix="/board", tags=["제안 게시판"])


class PostBody(BaseModel):
    title: str
    body: str
    category: str
    visibility: str


class CommentBody(BaseModel):
    body: str
    parent_id: str = ""


class StatusBody(BaseModel):
    status: str


class TextBody(BaseModel):
    body: str


class RestrictionBody(BaseModel):
    user_id: str


def _call(fn, *args, **kwargs):
    try:
        return fn(*args, **kwargs)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    except PermissionError as error:
        raise HTTPException(status_code=403, detail=str(error)) from error
    except LookupError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except RuntimeError as error:
        raise HTTPException(status_code=503, detail="게시판 저장소를 사용할 수 없습니다.") from error


def _session(request: Request, roles: set[str] | None = None) -> dict:
    return auth.require_session(request, roles)


@router.get("/notices")
def notices():
    """미로그인 접근 가능. 공식·공개·고정 게시글만 반환. 개인정보 없음."""
    return _call(board.list_public_notices)


@router.get("/posts")
def posts(
    request: Request,
    q: str = "",
    category: str = "",
    status: str = "",
    visibility: str = "",
    limit: int = Query(default=20, ge=1, le=50),
    cursor: str = "",
):
    return _call(board.list_posts, _session(request), query=q, category=category, status=status, visibility=visibility, limit=limit, cursor=cursor)


@router.post("/posts")
def create(body: PostBody, request: Request):
    return _call(board.create_post, _session(request), body.title, body.body, body.category, body.visibility)


@router.get("/posts/{post_id}")
def get(post_id: str, request: Request):
    return _call(board.get_post, _session(request), post_id)


@router.patch("/posts/{post_id}")
def update(post_id: str, body: PostBody, request: Request):
    return _call(board.update_post, _session(request), post_id, body.title, body.body, body.category, body.visibility)


@router.delete("/posts/{post_id}")
def delete(post_id: str, request: Request):
    return _call(board.delete_post, _session(request), post_id)


@router.get("/posts/{post_id}/comments")
def comments(post_id: str, request: Request):
    return {"items": _call(board.list_comments, _session(request), post_id)}


@router.post("/posts/{post_id}/comments")
def comment(post_id: str, body: CommentBody, request: Request):
    return _call(board.create_comment, _session(request), post_id, body.body, body.parent_id)


@router.post("/posts/{post_id}/likes")
def like(post_id: str, request: Request):
    return _call(board.like_post, _session(request), post_id, True)


@router.delete("/posts/{post_id}/likes")
def unlike(post_id: str, request: Request):
    return _call(board.like_post, _session(request), post_id, False)


@router.post("/admin/posts/{post_id}/pin")
def pin_post(post_id: str, request: Request):
    return _call(board.pin_post, _session(request, {"admin"}), post_id, True)


@router.post("/admin/posts/{post_id}/unpin")
def unpin_post(post_id: str, request: Request):
    return _call(board.pin_post, _session(request, {"admin"}), post_id, False)


@router.post("/admin/seed")
def seed(request: Request):
    """초기 공식 게시글 등록 — 관리자 전용. 중복 호출 시 아무것도 추가하지 않습니다."""
    return _call(board.seed_official_posts, _session(request, {"admin"}))


@router.post("/admin/posts/{post_id}/status")
def status(post_id: str, body: StatusBody, request: Request):
    return _call(board.set_status, _session(request, {"admin"}), post_id, body.status)


@router.post("/admin/posts/{post_id}/hide")
def hide_post(post_id: str, request: Request):
    return _call(board.hide_post, _session(request, {"admin"}), post_id, True)


@router.post("/admin/posts/{post_id}/restore")
def restore_post(post_id: str, request: Request):
    return _call(board.hide_post, _session(request, {"admin"}), post_id, False)


@router.post("/admin/posts/{post_id}/comments/{comment_id}/hide")
def hide_comment(post_id: str, comment_id: str, request: Request):
    return _call(board.hide_comment, _session(request, {"admin"}), post_id, comment_id, True)


@router.post("/admin/posts/{post_id}/comments/{comment_id}/restore")
def restore_comment(post_id: str, comment_id: str, request: Request):
    return _call(board.hide_comment, _session(request, {"admin"}), post_id, comment_id, False)


@router.post("/admin/posts/{post_id}/official-answer")
def official_answer(post_id: str, body: TextBody, request: Request):
    return _call(board.official_answer, _session(request, {"admin"}), post_id, body.body)


@router.post("/admin/posts/{post_id}/official-answer/draft")
def official_answer_draft(post_id: str, request: Request):
    """운영자가 누를 때만 Gemini 초안 하나를 만듭니다(채팅 아님). 등록은 하지 않고, 고쳐서 등록은 기존 official-answer 로 합니다."""
    call = (
        helper.gemini_call(settings.gemini_api_key, settings.gemini_model, system=board.AI_DRAFT_SYSTEM, max_tokens=240)
        if settings.gemini_api_key
        else None
    )
    return _call(board.draft_official_answer, _session(request, {"admin"}), post_id, call)


@router.post("/admin/users/block")
def block_user(body: RestrictionBody, request: Request):
    return _call(board.restrict_user, _session(request, {"admin"}), body.user_id, True)


@router.post("/admin/users/unblock")
def unblock_user(body: RestrictionBody, request: Request):
    return _call(board.restrict_user, _session(request, {"admin"}), body.user_id, False)
