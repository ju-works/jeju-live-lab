"""서버의 시작점. 앱을 만들고, 주소 묶음(라우터)을 끼웁니다.

실행:  .venv/Scripts/uvicorn main:app --reload        (api 폴더에서)
확인:  http://localhost:8000/docs                    (주소를 직접 눌러 볼 수 있는 화면)

구조 (수업 자료 jeju-hanbakwi 와 같은 방식)
  routers/   주소 — 요청을 받아 넘기고 결과를 돌려주기만 합니다
  services/  일 — 공공 API 부르기, 데이터 모으기
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import settings
from routers import ai, auth, board, classroom, now, space

app = FastAPI(title="제주 라이브랩 API", version="0.1.0")

# 다른 주소의 화면(웹)이 이 서버를 부를 수 있게 허락합니다. 개발 중에는 localhost 의 어떤 포트든 허용.
# 10.0.2.2 = 안드로이드 에뮬레이터에서 본 내 컴퓨터(앱 안에서 연 웹 화면이 서버를 부를 때).
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1|10\.0\.2\.2)(:\d+)?",
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["*"],
    allow_credentials=True,
)


@app.get("/health", tags=["시스템"])
def health():
    return {"ok": True}


@app.get("/status", tags=["시스템"])
def status():
    """키가 들어 있는지만 알려 줍니다(키 값은 절대 내보내지 않음)."""
    return {"data_go_kr_key": bool(settings.data_go_kr_key), "ai": "ai" if settings.gemini_api_key else "rule"}


app.include_router(now.router)  # /now
app.include_router(space.router)  # /space/tle
app.include_router(classroom.router)  # /class
app.include_router(ai.router)  # /ai/helper
app.include_router(auth.router)  # /auth
app.include_router(board.router)  # /board
