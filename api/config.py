"""환경변수(.env)를 한 곳에서 읽습니다.

비밀 값은 코드에 적지 않고 api/.env 파일에 둡니다. (.env 는 git 에 올라가지 않습니다)
처음에는 .env.example 을 .env 로 복사해서 값을 채우세요.
"""

import logging
import os
from pathlib import Path

from dotenv import load_dotenv

log = logging.getLogger("uvicorn.error")

# 어디서 실행하든 api/.env 를 읽도록 이 파일 위치를 기준으로 찾습니다.
load_dotenv(Path(__file__).parent / ".env")
# 개인 PC에서는 로컬 전용 키를 .env.local에 둘 수 있어요(.env가 우선).
load_dotenv(Path(__file__).parent / ".env.local")


def _env(name: str, default: str = "") -> str:
    return os.getenv(name, default).strip()


def _origins(raw: str) -> list[str]:
    """쉼표로 나눈 허용 주소 목록. '*'(전체 허용)는 쿠키 인증과 같이 쓰면 위험해서 무시합니다."""
    values = [o.strip() for o in raw.split(",") if o.strip()]
    if "*" in values:
        log.warning("ALLOWED_ORIGINS 에 '*' 가 있어 무시합니다(쿠키 인증 중인 서버는 전체 허용을 쓰지 않습니다).")
        values = [o for o in values if o != "*"]
    return values


class Settings:
    # 공공데이터포털 인증키(Decoding). 기상청 · 천문연구원 · 해양조사원 API 를 모두 이 키로 부릅니다.
    data_go_kr_key = _env("DATA_GO_KR_KEY")

    # 기상청 API허브 인증키(천리안 2A 위성 영상). 없으면 위성 사진 없이 관측 비교만 합니다.
    kma_hub_key = _env("KMA_HUB_KEY")

    # Gemini. 없으면 AI 없이 문장 사전으로만 답합니다. (CLAUDE.md 11장)
    gemini_api_key = _env("GEMINI_API_KEY")
    gemini_model = _env("GEMINI_MODEL", "gemini-3.5-flash-lite")  # 빠르고 싼 Flash-Lite(2026-12-03 실측 1초)

    # 제안 게시판 관리자 인증용 비밀값. 비어 있으면 관리자 로그인을 허용하지 않습니다.
    board_admin_secret = _env("BOARD_ADMIN_SECRET")

    # 이 서버를 불러도 되는 화면 주소들(쉼표로 구분)
    allowed_origins = _origins(_env("ALLOWED_ORIGINS", "http://localhost:3100,http://127.0.0.1:3100,http://localhost:3000"))


settings = Settings()
