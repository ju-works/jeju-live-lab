"""AI 주소: 검토한 문장의 말투 다듬기. 키가 없으면 원래 문장을 그대로 돌려줍니다."""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from config import settings
from services import polish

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
