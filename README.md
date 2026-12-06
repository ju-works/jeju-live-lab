# 제주 라이브랩 | JEJU LIVE LAB
> 오늘의 제주가 오늘의 교과서가 된다.

공공데이터 기반 제주 자연·미래산업 탐구 웹·앱 · 2026년 12월 2차 중간평가

[서비스 체험](https://jeju-live-lab.vercel.app) · [포트폴리오 PDF](./portfolio/jeju_live_lab_portfolio.pdf) · [PPTX](./portfolio/jeju_live_lab_portfolio.pptx) · [API 문서](https://jeju-live-lab-api.vercel.app/docs)

## 목차
1. [소개](#1-소개)
2. [화면](#2-화면)
3. [주소](#3-주소)
4. [구조 그림](#4-구조-그림)
5. [내가 바꾼 것](#5-내가-바꾼-것)
6. [배운 점](#6-배운-점)
7. [출처](#7-출처)

## 1. 소개
제주권 3대 성장엔진(재생에너지 융복합시스템, 소형위성시스템, 청정바이오 웰니스)을 일상 자연 관찰과 연결합니다. 만 5세부터 초등 5학년까지 만나기 → 느끼기 → 관찰하기 → 재고 계산하기로 탐구 깊이를 높입니다.

| 사용자 | 제공 가치 |
|---|---|
| 어린이 | 그림 선택, 예측, 기록, 감귤 보상으로 발견의 즐거움 |
| 교사 | 오늘의 관측값을 담은 학습지와 학급 관리 |
| 보호자 | 초대 코드 기반 탐구 기록 열람 |

## 2. 화면
실제 웹·앱 캡처와 설계도는 [59쪽 포트폴리오](./portfolio/jeju_live_lab_portfolio.pdf)의 구현 화면(30~50쪽)에서 확인할 수 있습니다.

- 오늘 제주, 3D 지도, 에너지·우주·바다와 한라산·바이오 연구소
- 천리안 위성영상, ISS, 자연 도감, 물 순환 및 놀이
- 탐구 미션, 연령별 노트, 탐구 친구 10종, 보물 상자
- 교사용 학습지, 학급 코드, 투표·칭찬, 보호자 연계
- Flutter 앱 및 모바일 반응형 웹

## 3. 주소
| 산출물 | 링크 |
|---|---|
| 운영 웹 | [Vercel](https://jeju-live-lab.vercel.app) |
| 서버 | [Swagger](https://jeju-live-lab-api.vercel.app/docs) |
| PDF | [보기](./portfolio/jeju_live_lab_portfolio.pdf) |
| PPTX | [파일](./portfolio/jeju_live_lab_portfolio.pptx) |
| 소개 영상 | 최종 제출 시 추가 예정 |

<img src="portfolio/qr_web.png" alt="제주 라이브랩 웹 접속 QR" width="180">

## 4. 구조 그림
```mermaid
flowchart LR
 W[Next.js 웹] --> A[FastAPI]
 F[Flutter 앱] --> A
 F -->|WebView| W
 A --> D[공공데이터 및 기상청 API허브]
 A --> S[SQLite / Upstash Redis]
 A --> G[Gemini 선택 호출 / 규칙 대체]
```

웹: Next.js, React, TypeScript, Tailwind CSS, Three.js. 앱: Flutter. 서버: FastAPI. 학급 데이터는 로컬 SQLite 또는 운영 Redis에 저장하며 개인 노트와 보상은 기기별로 저장합니다. SQLite의 classes, diary, votes, praise 관계는 논리적 관계이며 FK 제약은 없습니다.

| 데이터 출처 | 활용 |
|---|---|
| 공공데이터포털 신청 6종 | 단기예보, 수온, 부이, 조위, 월령, 출몰 정보 |
| 기상청 API허브 추가 6종 | 위성 목록·다운로드, AWS 기온, ASOS 일사량, 자외선, 특보 |

신청과 실제 호출 성공은 구분합니다. 관측 실패 시 임의 값을 생성하지 않습니다.

## 5. 내가 바꾼 것
강사 샘플의 3D 지도 기반을 확장하여 에너지·물 순환·우주 탐구 겹과 시점을 추가했습니다. 연령별 UX, 탐구 루프, 탭 기반 화면, 실제 관측값 연계, 학급 기능과 Flutter 앱을 구현했습니다.

AI 협업: Claude·Claude Code(교육기관 Team), Gemini·Antigravity(학생 혜택), ChatGPT·Codex(개인 Plus), Orca 작업 환경. 서비스 내부 Gemini API와 개발 도구 구독은 별개입니다.

## 6. 배운 점
외부 데이터 결측 처리, 웹·앱 연동, 인증과 저장 구조, 운영 검증의 중요성을 경험했습니다. FastAPI 모듈 누락 오류는 API 루트 배포로 수정했습니다.

| 2026.12.04 테스트 로그 기준 | 통과 |
|---|---:|
| 웹 Vitest | 177 |
| 서버 pytest | 60 |
| Flutter | 41 |
| 합계 | 278 |

운영 웹·API 배포 완료 보고. 실기기·물리 프린터·보호자 기록 연결 검증, 위성·ISS 간헐적 시간 초과 개선은 남아 있습니다. Supabase는 도입 보류이며 Gemini 생성 응답 캡처는 미확보입니다. 2027년 이후 사용자 검증과 데이터·콘텐츠 확장을 검토합니다.

## 7. 출처
- [강사 샘플 및 3D 지도 기반](https://github.com/lsy3709/jeju-hanbakwi)
- [공공데이터포털](https://www.data.go.kr/)
- [기상청 API허브](https://apihub.kma.go.kr/)
- [제주 정책보도](https://www.nabis.go.kr/etcDetailView.do?gbnCode=P50&menucd=50&poIdx=24026&refCode=50)
- [연합뉴스](https://www.yna.co.kr/view/AKR20261203071200056)
- 산업통상부 5극3특 권역별 성장엔진(안), p.12 (포트폴리오 5쪽)
