# AI 규칙 자세히 (수업 자료 방식)

> CLAUDE.md 에서 옮겨 온 내용입니다 (2026-12-02). 필요할 때만 읽습니다.

## 11. AI 규칙: 수업 자료 방식 + 할루시네이션 금지 (2026-12-01)
수업 자료 `C:\work\jeju\jeju-hanbakwi` 에서 실제로 확인한 방식을 그대로 따른다.
참고 파일: `api/services/plan_ai.py`, `api/services/planner.py`, `api/config.py`, `api/.env.example`, `AGENTS.md`

### 수업 자료에서 확인한 것 (코드 기준)
- 구조: `web/`(Next.js, 화면만) → `api/`(FastAPI) → 외부 API·AI. 화면에서 AI 나 외부 API 를 직접 부르지 않음
- AI: Google Gemini, 파이썬 `google-genai` SDK. 키 `GEMINI_API_KEY`, 모델 `GEMINI_MODEL`(기본값 `gemini-3.5-flash-lite` — 2026-12-03 실측: 3.8-flash 는 504 시간 초과, 3.5-flash-lite 는 약 1초) — **`api/.env` 에만**
- AI 에게 **도구(함수)를 쥐여 주고**, 도구가 돌려준 데이터만 쓰게 함 (`search_spots`, `get_weather`)
- AI 답(JSON)을 **그대로 믿지 않고 검사** — 도구로 보여 준 것이 아니면 버림 (`build_plan_from_ai`)
- **전략 패턴:** AI 방식 → 실패하면 규칙 방식. 키가 없거나 시간 초과·이상한 답이어도 서비스는 답을 줌 (`choose_planners`)
- 시간 제한(한 번 20초, 전체 50초), 왕복 횟수 제한, temperature 0.4, thinking 낮게
- 사용자가 자기 키를 보내면(X-Gemini-Key) 그 요청에만 쓰고 저장·로그 안 함 / 토큰 사용량 기록

### 우리 앱에 적용 — 할루시네이션 금지 규칙
1. **관측 숫자는 실시간 데이터에서만 표시한다.** Gemini 도우미는 숫자·관측값을 수집하거나 임의로 만들지 않는다.
2. 공통 도우미(`/ai/helper`)에는 검토한 문장과 관측 사실을 최대 4줄까지 보낸다. 아이의 이름·학급 코드·자유 글은 보내지 않는다.
3. 서버가 JSON 형식 · 길이 · 금지어 · 입력에 없는 숫자를 검사한다. AI 응답은 입력된 사실 안에서만 작성하도록 지시한다.
4. 검사 실패 · 오류 · 키 없음이면 검토한 사실을 바탕으로 정해진 도우미 카드를 돌려준다. AI 없이도 기능이 동작해야 한다.
5. 아이의 자유 질문이나 자유 대화 기능은 두지 않는다. 답할 사실이 없으면 만들지 않고 선생님께 물어보도록 안내한다.

### 키
- Gemini 키는 Google AI Studio 에서 받음. 무료 등급의 한도·데이터 이용 조건은 키 받을 때 AI Studio 화면에서 확인 (아직 확인 안 함 ⏳)


## 현재 서버 기능 (`api/services/helper.py` · `POST /ai/helper`)
- 탐구 노트 · 자연 도감 · 궁금증 카드에 짧은 도우미 카드를 제공합니다. 키 `GEMINI_API_KEY`와 모델 `GEMINI_MODEL` 설정은 그대로 사용합니다.
- 검사: JSON · 길이 · 금지어 · 입력에 없는 숫자. 같은 요청은 서버 메모리에 캐시합니다.
- 키 없음 · 시간 초과 · 오류 · 검사 실패 시 정해진 규칙 카드로 대체합니다.
- 2026-12-07에 웹·Flutter 말투 다듬기 UI와 어른 메뉴 AI 검색을 제거했습니다. 현재 호출자가 없는 `POST /ai/polish`, `POST /ai/ask` 경로와 전용 서비스도 제거했습니다. 공용 Gemini 도우미는 유지합니다.
