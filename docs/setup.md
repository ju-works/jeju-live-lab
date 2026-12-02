# 다른 컴퓨터에서 처음 시작하기

## Windows (지금 PC, cmd 창)
```
cd C:\Users\user\jeju-live-lab
git pull

cd api
copy .env.example .env
notepad .env                 :: DATA_GO_KR_KEY= 뒤에 공공데이터포털 "일반 인증키(Decoding)", GEMINI_API_KEY= 뒤에 Gemini 키를 붙여 넣고 저장 (채팅에 붙이지 않기)
python -m venv .venv
.venv\Scripts\pip install -r requirements-dev.txt
.venv\Scripts\python -m pytest
.venv\Scripts\uvicorn main:app --reload --port 8100

:: 새 cmd 창
cd C:\Users\user\jeju-live-lab\web
npm install
echo NEXT_PUBLIC_API_URL=http://localhost:8100> .env.local
npx vitest run
npm run dev -- -p 3100       :: 브라우저에서 http://localhost:3100
```
- 서버가 키를 읽었는지: http://localhost:8100/status → `data_go_kr_key: true`, `ai: "ai"`

## 맥 · 리눅스

> CLAUDE.md 에서 옮겨 온 내용입니다 (2026-12-02). 필요할 때만 읽습니다.

학교 PC 에서만 있던 것: `api/.env`(키), `api/.venv`, `web/node_modules`, `web/.env.local`. 이것들은 GitHub 에 없으니 새로 만듭니다.

```bash
git clone https://github.com/yyjj9408-crypto/jeju-live-lab.git
cd jeju-live-lab

# 서버
cd api
python3 -m venv .venv
.venv/bin/pip install -r requirements-dev.txt
cp .env.example .env        # 그리고 .env 에 DATA_GO_KR_KEY(공공데이터포털 Decoding 키) · GEMINI_API_KEY 를 직접 넣기 (채팅에 붙이지 않기)
.venv/bin/python -m pytest  # 22개 통과 확인
.venv/bin/uvicorn main:app --reload --port 8100

# 웹 (새 터미널)
cd web
npm install
echo "NEXT_PUBLIC_API_URL=http://localhost:8100" > .env.local
npx vitest run              # 75개 통과 확인
npm run dev -- -p 3100      # http://localhost:3100
```
- 맥에서는 `.venv/Scripts/...` 대신 `.venv/bin/...`
- 키는 공공데이터포털 마이페이지(아무 승인 API → 일반 인증키 Decoding)와 Google AI Studio 에서 다시 복사
- 수업 자료(jeju-hanbakwi)를 참고하려면 그 저장소도 clone (CLAUDE.md 의 `C:\work\jeju\jeju-hanbakwi` 경로는 학교 PC 기준)
