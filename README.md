# 제주 라이브랩 | JEJU LIVE LAB

> 오늘의 제주가 오늘의 교과서가 된다.

공공데이터 기반 제주 자연·미래산업 탐구 웹·앱. 어린이의 일상 관찰을 **에너지·우주·바이오** 탐구와 기록으로 연결합니다.

[운영 웹](https://jeju-live-lab.vercel.app) · [API 문서](https://jeju-live-lab-api.vercel.app/docs) · [GitHub main](https://github.com/yyjj9408-crypto/jeju-live-lab/tree/main)

## 제출물 및 체험 링크

| 제출물 | 위치 및 상태 |
|---|---|
| 웹 서비스 | [jeju-live-lab.vercel.app](https://jeju-live-lab.vercel.app) |
| API 문서 | [Swagger](https://jeju-live-lab-api.vercel.app/docs) |
| 모바일 접속 QR | [QR 이미지](portfolio/qr_web.png) |
| 최종 포트폴리오 PPTX | [최종 발표용 PPTX](portfolio/jeju_live_lab_portfolio.pptx) |
| 소개 영상 | [최종 웹·앱 시연 영상](portfolio/jeju_live_lab_intro.mp4) · [디스코드 공유용](portfolio/jeju_live_lab_intro_discord_10MB_new.mp4) |
| 최종 포트폴리오 PDF | [jeju_live_lab_portfolio.pdf](portfolio/jeju_live_lab_portfolio.pdf) |
| 중간 제출물 보관 | [portfolio/deliverables](portfolio/deliverables/) | 이전 PDF·PPTX 보존 |
| Flutter 릴리스 APK | 최종 제출 폴더의 `04_APK/jeju-live-lab-release.apk` |

<img src="portfolio/qr_web.png" alt="제주 라이브랩 웹 접속 QR" width="180">

## 프로젝트 소개

제주에서 실제로 관측되는 자연 데이터를 아이들이 직접 살펴보고, 질문·예측·탐구·기록을 이어가도록 만든 교육 서비스입니다. 유아부터 초등 고학년까지 5단계 학년 선택 체계를 제공하며, 어린이·교사·보호자 경험을 웹과 Flutter 앱으로 구성했습니다.

| 사용자 | 주요 경험 |
|---|---|
| 어린이 | 마스코트 선택, 자연 관찰, 미션, 탐구 노트, 기기별 보상 기록 |
| 교사 | 관측 데이터 학습지, 수업 화면, 학급 탐구 기록 |
| 보호자 | 초대 코드로 연결된 아이의 탐구 기록 확인 |
| 운영자 | 게시글·댓글 관리, 상태 관리, 공식 답변 지원 |

## 주요 기능

- **오늘, 제주**: 3D 제주 지도, 관측 레이어 8종, 관측 시각·출처 표시, 시간 이동과 최근 30일 탐색
- **개인화**: 마스코트 12종, 닉네임·학급 코드, 5단계 ageBand 선택, 탐구 성향 6개 분야와 맞춤 추천
- **자연 도감**: 연령별 자연 콘텐츠, 상세 탐구와 음성 읽기
- **미래 연구소**: 에너지·우주·바이오 주제의 탐구 콘텐츠
- **오늘의 도전**: 주제별 미션과 20종 그림카드, 관찰·예측·기록 흐름
- **제주 놀이터**: 자연과 과학을 체험하는 놀이 콘텐츠
- **탐구 노트**: 관찰 기록, 단계별 진행과 활동 현황
- **게이미피케이션**: 감귤, 배지·스탬프, 보물찾기·상자, 미래 조각 등 구현된 수집·보상
- **선생님·보호자 공간**: 학습 지원, 학급·가정의 탐구 기록 연결, 개인정보 보호 안내
- **제안·요청 게시판**: 공개·비공개 글, 댓글·답글, 공감, 처리 상태와 운영자 권한 관리

개인 탐구 기록과 보상은 사용자 기기에 저장됩니다. 학급·게시판 기능은 서버의 역할 및 소유권 검증을 거칩니다. 사용하지 못한 관측값을 임의로 만들어 표시하지 않습니다.

## 시스템 구조

```mermaid
flowchart LR
  W[Next.js 웹 · Three.js] -->|HTTPS API| A[FastAPI]
  F[Flutter 앱] -->|네이티브 기능·API| A
  F -->|일부 화면 재사용| W
  A --> P[공공데이터포털]
  A --> K[기상청 API허브]
  A --> G[Gemini 선택 호출]
  A --> D[Upstash Redis 또는 SQLite]
  W --> L[브라우저 기기별 저장]
  F --> M[앱 기기별 저장]
```

웹과 API는 Vercel에 배포되어 있습니다. Flutter는 네이티브 화면과 웹뷰를 함께 사용합니다. 학급·게시판 저장소는 환경 설정에 따라 Upstash Redis 또는 SQLite를 사용하며 개인 기록은 웹 브라우저와 앱의 각 기기에 보관합니다.

## 프로젝트 폴더

| 경로 | 내용 |
|---|---|
| `web/` | Next.js 웹 화면, API 클라이언트와 Three.js 지도 |
| `app/` | Flutter 앱 화면, 웹뷰 브리지 및 기기별 기능 |
| `api/` | FastAPI 라우터·서비스·인증·저장소와 테스트 |
| `docs/` | 설계, API·보안·실행 문서 및 개발 로그 |
| `portfolio/` | 제출용 PPTX·PDF, QR 및 포트폴리오 자료 |
| `backup/` | 이미지·자산 백업 |

## 공공데이터와 AI

공공데이터포털 6종과 기상청 API허브 7종을 신청·연동 대상으로 관리합니다. 서비스는 단기예보, 해양 관측, 천문 정보, AWS·ASOS 관측, 위성 자료와 기상특보 등 실제 제공되는 데이터에 연결됩니다. **신청 건수는 해당 API의 모든 호출 성공을 뜻하지 않으며**, 데이터 종류별 제공 시각·결측·외부 응답 상태를 구분합니다.

Gemini는 운영자가 요청할 때 공식 답변 초안을 만드는 서버 기능에 사용합니다. 운영자가 직접 검토·수정·승인하며 AI 없이 작성할 수도 있습니다. API 키는 서버 환경변수에 두고, 어린이 개인 활동 정보를 AI 요청에 보내지 않도록 범위를 제한합니다. 개발 에이전트의 사용과 서비스 내 Gemini 호출은 별개입니다.

## 개발 문서와 실행

주요 문서: [개발 이력](docs/devlog.md) · [API](docs/api.md) · [보안](docs/security-owasp.md) · [설정 및 실행](docs/setup.md) · [배포](docs/deploy.md)

로컬 실행은 API, 웹, 앱을 각 디렉터리에서 준비합니다. 비밀 키는 저장소에 넣지 말고 각 개발·배포 환경의 서버 환경변수로 설정하세요.

```bash
# API
cd api
python -m uvicorn main:app --reload --port 8100

# 웹 (별도 터미널)
cd web
npm install
npm run dev -- -p 3100

# Flutter (별도 터미널)
cd app
flutter pub get
flutter run
```

검사 명령과 환경 설정은 위 실행 문서 및 `AGENTS.md`를 확인하세요.

## 개발·검증·운영

최종 통합 기준 커밋은 `1fa0bed`입니다. 2026-12-08 [개발일지](docs/devlog.md) 기준 구성요소별 자동화 테스트 **API 84개, 웹 199개, Flutter 49개(총 332개)** 통과 기록을 확인했습니다. API는 게시판 기능 추가로 8개 증가했으며, Flutter 분석 지적 0건, 웹 타입 검사와 프로덕션 빌드 통과 기록도 있습니다. API 84개는 로컬 검증, Flutter 49개는 최신 홈 리디자인 이전 검증 기록이며 동일 배포본의 통합 테스트 결과는 아닙니다. 최신 게시판 API 운영 재배포는 별도 확인이 필요합니다. 이는 교육 효과나 사용자 만족도 측정 결과를 뜻하지 않습니다.

보안 측면에서는 역할별 서버 인증, 해시 기반 PIN·교사 자격 검증, 운영자 별도 권한, 게시판 접근 제한, 비밀 환경변수 관리, 입력·호출 제한을 적용합니다. SQLite의 테이블 간 학급 코드 연결은 논리 관계이며 외래 키 제약과 구분합니다.

## 기술 스택 및 출처

| 영역 | 기술 |
|---|---|
| 웹 | Next.js, React, TypeScript, Tailwind CSS, Three.js |
| 앱 | Flutter, Dart, WebView |
| API | Python, FastAPI, Pydantic |
| 저장 | Upstash Redis, SQLite, 브라우저·기기별 저장소 |
| AI | Google Gemini API(서버에서 선택 호출) |
| 배포 | Vercel |

- [강사 샘플 — 제주 한 바퀴](https://github.com/lsy3709/jeju-hanbakwi)
- [공공데이터포털](https://www.data.go.kr/)
- [기상청 API허브](https://apihub.kma.go.kr/)
- [제주특별자치도 정책 자료](https://www.nabis.go.kr/etcDetailView.do?gbnCode=P50&menucd=50&poIdx=24026&refCode=50)
- [정부 5극3특 성장엔진 자료](https://www.motir.go.kr/attach/down/c26df36c4f964b1523b31be51e734922/dcedbf490fa74eb8a9388655321518c3/778bdbf5db9ced7c8fd52756c00bf0cd#page=12)
