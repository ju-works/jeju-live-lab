# 제출물 — 「제주 라이브랩」

제주 라이브랩 프로젝트의 소개 영상, 포트폴리오, 배포 주소 및 QR 코드를 모아 둔 공간입니다.

| 번호 | 제출 항목 | 파일 · 주소 | 설명 |
|---|---|---|---|
| 1 | 기능 구현 · 소개 영상 | [jeju_live_lab_intro.mp4](jeju_live_lab_intro.mp4) | 최종 웹 소개·시연 영상 |
| 2 | 포트폴리오 PDF | [jeju_live_lab_portfolio.pdf](jeju_live_lab_portfolio.pdf) | 59쪽. 기획 배경 · 시스템 구조 · 기능 · 화면 · DB · API · 테스트 · 배포 |
| 3 | Vercel 배포 주소와 QR 코드 | 웹 <https://jeju-live-lab.vercel.app> · 서버 <https://jeju-live-lab-api.vercel.app/docs> · [qr_web.png](qr_web.png) | QR을 휴대폰 카메라로 찍으면 웹이 열립니다. |
| 4 | 포트폴리오 PPTX | [jeju_live_lab_portfolio.pptx](jeju_live_lab_portfolio.pptx) | 16:9, 59장. 수정 가능한 발표용 원본 |
| 5 | GitHub 코드 | <https://github.com/yyjj9408-crypto/jeju-live-lab> | 웹(Next.js) · 앱(Flutter) · 서버(FastAPI) 소스 |

<img src="qr_web.png" alt="제주 라이브랩 웹 접속 QR" width="250">

## 자료 업데이트

소개 영상은 최종본을 등록했습니다. 포트폴리오 PPTX·PDF는 현재 등록된 자료를 유지하며, 최종본 제작 완료 후 교체할 예정입니다.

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
- **영상:** [최종 웹 시연 영상](jeju_live_lab_intro.mp4)을 확인할 수 있습니다.

## 검증 기준 및 출처

2026-12-08 [개발일지](../docs/devlog.md) 기준 구성요소별 자동화 테스트 332건 통과 기록(웹 199 · 서버 84 · Flutter 49), Flutter 분석 지적 0건, 웹 타입 검사 및 프로덕션 빌드 통과. 서버는 게시판 기능 추가로 8건 증가했으며 로컬 검증 기준입니다. Flutter는 최신 홈 리디자인 이전 검증 기록입니다. 최신 게시판 API 운영 재배포는 별도 확인이 필요하며 자세한 내용은 [홈 README](../README.md)를 참고하세요. 앱 실기기·물리 프린터 검증 및 Gemini 실제 생성 응답 캡처의 완료 여부는 별도 확인이 필요합니다.

3D 지도 제작의 기반은 [강사님 「제주 한 바퀴」 저장소](https://github.com/lsy3709/jeju-hanbakwi)를 참고했고 제주 라이브랩 목적에 맞게 확장했습니다. 공공데이터 출처는 [공공데이터포털](https://www.data.go.kr/)과 [기상청 API허브](https://apihub.kma.go.kr/)입니다.
