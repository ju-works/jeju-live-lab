# 다른 AI 도구로 이어서 할 때 (Antigravity · Gemini · Codex 등)

이 저장소는 Claude Code 로 만들었고, 규칙과 결정은 **`CLAUDE.md`**, 오늘까지의 상태 · 오류 · 다음 순서는 **`docs/devlog.md` 맨 아래 "인수인계"** 에 있습니다. 작업 전에 이 두 곳을 먼저 읽고, 적힌 결정을 뒤집지 마세요.
(Gemini CLI 는 `GEMINI.md`, 다른 도구는 이 파일을 먼저 읽습니다. 모두 `CLAUDE.md` 를 가리킵니다.)
**작업 방식(전역 규칙)은 `docs/global-rules.md` 를 먼저 읽고 그대로 따르세요** — 사용량 절약 · 작업 순서(기획 → 쪼개기 → 개발 → 테스트 → 확인 → 커밋) · 모델 나눠 쓰기 · 세션 관리.
**최신 상태 · 다음 할 일은 `docs/devlog.md` 맨 아래 "2026-12-04 오후" 절.** 화면은 세로 스크롤 대신 탭(`KidTabs`)으로 — 사용자 결정.

## 반드시 지킬 것
- 작업 브랜치: `my-jeju`. `main` 은 중간 산출물 배포 링크라 **건드리지 않음**(사용자가 말할 때까지).
- 한 번에 한 기능 · 한 화면만. 다른 화면은 건드리지 않음. 바뀐 파일 경로만 짧게 보고.
- 디자인 유지: 아이보리 바탕(`#F7F2EA`), 주황 포인트(`#FF8A3D`), 둥근 카드, 마스코트 5인방 + 새 5종(`web/public/crew/`), 말풍선 2줄 이하, 유아 · 저학년 · 고학년 3단계 글자 크기, 3D 제주 메인 지도. 관광 · 명소 · 가 볼 곳 · 외국인 · 특산품 말 쓰지 않음.
- 실시간 데이터만: 고정 자료를 "오늘 값"처럼 보이게 하지 않음. 값이 없으면 지어내지 않고 "—"와 이유.
- 비밀: `.env` 는 절대 커밋하지 않음. API 키는 서버 환경변수에만(로컬 `api/.env`, 배포는 Vercel 환경변수). 프론트 코드 · 로그 · 채팅에 키 값을 쓰지 않음(이름만).
- 새 패키지는 설치 전에 이름과 이유를 사용자에게 먼저 말하기. 현재 `satellite.js` 는 6.0.2 고정(7.x 빌드 실패).
- 배포는 **반드시 `api/` 폴더에서**: `cd api && npx -y vercel@latest deploy --prod --yes` (저장소 루트에서 배포하면 `.env` 가 올라갈 수 있음).
- 커밋 메시지는 한국어 한 줄. 끝나면 `docs/devlog.md` 에 기록 → 커밋 → `git push origin my-jeju`.
- 확인하지 않은 것은 "확인 안 함"이라고 적기.

## 실행 · 검사
- 서버(`api/`): `.venv/Scripts/python -m pytest -q` (현재 56개 통과), 실행 `.venv/Scripts/uvicorn main:app --reload --port 8100`
- 웹(`web/`): `npx vitest run` (현재 175개), `npx tsc --noEmit -p .`, `npx eslint <파일>`, 실행 `npm run dev -- -p 3100`
- 앱(`app/`): `flutter test` (현재 36개), `flutter analyze lib`
- 3D 화면이 이상하면 Next 개발 서버를 껐다 켜기(Fast Refresh 가 반영 안 한 적 있음)
- 에뮬레이터(Medium_Phone2)는 이 PC 에서 CLI 로 안 뜸 → 앱 화면은 아직 눈으로 확인 못 함

## 다음 할 일
`docs/devlog.md` 맨 아래 "인수인계 · 다음 순서" 를 그대로 따르세요.
