# 제출물 — 「제주 라이브랩」 2차 중간평가

강사님 「제주 한 바퀴」 프로젝트의 제출물 폴더 형식에 맞춰 정리했습니다. 이 폴더는 제주 라이브랩 프로젝트의 발표 자료와 산출물을 모아 둔 공간입니다.

| 번호 | 제출 항목 | 파일 · 주소 | 설명 |
|---|---|---|---|
| 1 | 기능 구현 · 소개 영상 | [jeju_live_lab_intro.mp4](jeju_live_lab_intro.mp4) | 약 2분 30초 소개·시연 영상. 웹 실제 기능과 Flutter 앱 화면 |
| 2 | 포트폴리오 PDF | [jeju_live_lab_portfolio.pdf](jeju_live_lab_portfolio.pdf) | 59쪽. 기획 배경 · 시스템 구조 · 기능 · 화면 · DB · API · 테스트 · 배포 |
| 3 | Vercel 배포 주소와 QR 코드 | 웹 <https://jeju-live-lab.vercel.app> · 서버 <https://jeju-live-lab-api.vercel.app/docs> · [qr_web.png](qr_web.png) | QR을 휴대폰 카메라로 찍으면 웹이 열립니다. |
| 4 | 포트폴리오 PPTX | [jeju_live_lab_portfolio.pptx](jeju_live_lab_portfolio.pptx) | 16:9, 59장. 수정 가능한 발표용 원본 |
| 5 | GitHub 코드 | <https://github.com/yyjj9408-crypto/jeju-live-lab> | 웹(Next.js) · 앱(Flutter) · 서버(FastAPI) 소스 |

<img src="qr_web.png" alt="제주 라이브랩 웹 접속 QR" width="250">

## 자료 업데이트

2026-12-05 중간평가 자료 수정본(59장): 4~6쪽 기획 배경 및 교육적 기획 의도 보강, 31쪽 Flutter 앱 구현 특징 및 화면 구성 정리, 34쪽 위성 탐구 화면 제목 정렬 개선. 추가 모바일 웹 캡처 및 최신 Flutter 앱 캡처는 최종 제출 자료에 반영 예정입니다.

## 프로젝트 개요

- **프로젝트명:** 제주 라이브랩 (JEJU LIVE LAB)
- **한 줄 소개:** 오늘의 제주가 오늘의 교과서가 된다.
- **대상:** 만 5세 유아~초등학교 5학년, 교사, 보호자
- **주제:** 제주의 자연과 에너지·우주·바이오 산업을 실제 공공데이터, 미션, 놀이, 관찰 기록으로 연결
- **주요 기능:** 3D 제주 지도, 연구소, 탐구 미션, 연령별 탐구 노트, 놀이·감귤 보상, 교사용 활동지 및 학급·보호자 연계

## 기획 배경

AI 전환(AX) 시대를 맞아 2026년 제주 3대 미래 성장산업인 **에너지·우주·바이오**에 주목했습니다. 어린이들이 일상 속 자연 관찰과 현장체험학습을 통해 제주의 미래산업을 자연스럽게 접하고, 흥미와 관심을 키울 수 있도록 기획했습니다.

- 정책 참고: [제주특별자치도 정책 보도자료](https://www.nabis.go.kr/etcDetailView.do?gbnCode=P50&menucd=50&poIdx=24026&refCode=50)

## AI 협업 개발 환경

| 구분 | 활용 도구 |
|---|---|
| Anthropic | Claude · Claude Code |
| OpenAI | ChatGPT · Codex |
| Google | Gemini · Antigravity |
| AI 협업 개발 환경 | Orca |

- Orca 프로그램을 통한 Claude Code · Codex · Antigravity 연결 및 작업별 활용
- 기획·설계, 기능 구현, 코드 검토, 테스트 및 화면 캡처

## 발표 자료 보는 방법

- **PDF:** 위 PDF 파일을 클릭하면 GitHub에서 미리보거나 다운로드할 수 있습니다.
- **PPTX:** 위 PPTX 파일을 내려받으면 발표 슬라이드를 편집할 수 있습니다.
- **웹:** Vercel 주소에서 현재 배포된 서비스를 체험할 수 있습니다.
- **앱:** Android 에뮬레이터에서 Flutter 앱을 검증했으며 앱스토어 배포 파일은 제공하지 않습니다.
- **영상:** 현재 폴더에는 없으며 최종 제출 때 추가할 예정입니다.

## 검증 기준 및 출처

2026-12-04 개발 보고 기준 테스트 278건 통과(웹 177 · 서버 60 · Flutter 41). 운영 웹·API 배포 완료 보고. 앱 실기기·물리 프린터 검증, Gemini 실제 생성 응답 캡처는 미완료입니다.

3D 지도 제작의 기반은 [강사님 「제주 한 바퀴」 저장소](https://github.com/lsy3709/jeju-hanbakwi)를 참고했고 제주 라이브랩 목적에 맞게 확장했습니다. 공공데이터 출처는 [공공데이터포털](https://www.data.go.kr/)과 [기상청 API허브](https://apihub.kma.go.kr/)입니다.
