"""AI 주소: 검토한 문장의 말투 다듬기(/ai/polish) · 기능 도우미 카드(/ai/helper, 채팅 아님).
키가 없거나 실패하면 정해진 문장으로 답합니다."""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from config import settings
from services import ask, helper, polish

router = APIRouter(prefix="/ai", tags=["AI"])


class PolishBody(BaseModel):
    age: str
    items: list[dict]


@router.post("/polish")
def polish_cards(body: PolishBody):
    call = polish.gemini_call(settings.gemini_api_key, settings.gemini_model) if settings.gemini_api_key else None
    try:
        return polish.polish(body.age, body.items, call)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error


class HelperBody(BaseModel):
    kind: str  # note(탐구 노트) · book(자연 도감) · wonder(궁금증 카드)
    mascot: str = ""
    topic: str = ""
    facts: list[str]  # 검토한 문장 · 오늘 관측값(4줄까지). 아이 이름 · 자유 글은 보내지 않아요


@router.post("/helper")
def helper_card(body: HelperBody):
    """짧은 카드 하나 {mode, reason, title, body, tip}. mode 가 rule 이면 정해진 카드예요."""
    call = helper.gemini_call(settings.gemini_api_key, settings.gemini_model) if settings.gemini_api_key else None
    try:
        return helper.helper(body.model_dump(), call)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error


class AskBody(BaseModel):
    question: str
    context: list[str] = []


@router.post("/ask")
def ask_question(body: AskBody):
    try:
        return ask.ask(settings.gemini_api_key, settings.gemini_model, body.question, body.context)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
