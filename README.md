# 제주 라이브랩 — 오늘의 제주가 오늘의 교과서가 된다

공공데이터 기반 제주 자연·미래산업 탐구 웹·앱. 유아 만 5세부터 초등 5학년까지, 교사와 보호자가 함께 활용하는 교육 서비스입니다.

## 목차
1. 소개
2. 화면
3. 주소 (웹·서버·영상·포트폴리오)
4. 구조 그림
5. 내가 바꾼 것
6. 배운 점
7. 출처

## 1. 소개
제주의 에너지·우주·바이오 산업과 자연환경을 실제 관측 데이터, 연령별 탐구 미션, 놀이, 기록으로 연결합니다.

## 2. 화면
- 오늘 제주 및 3D 지도, 연구소 4종, 자연 도감
- 탐구 미션, 연령별 탐구 노트, 놀이와 감귤 보상
- 교사용 활동지, 학급 관리, 보호자 연계
- Flutter 앱 및 반응형 웹

## 3. 주소
- [운영 웹](https://jeju-live-lab.vercel.app)
- [운영 API / Swagger](https://jeju-live-lab-api.vercel.app/docs)
- [포트폴리오 폴더](./portfolio/)
- PPT·PDF: 제출용 파일 업로드 예정
- 소개 영상: 최종 제출 시 추가 예정

## 4. 구조 그림
```mermaid
flowchart LR
 W[Next.js 웹] --> A[FastAPI]
 F[Flutter 앱] --> A
 F --> W
 A --> D[공공데이터 API]
 A --> S[SQLite / Upstash Redis]
 A --> G[Gemini 선택 호출 / 규칙 대체]
```
- `web/`: 웹
- `app/`: Flutter
- `api/`: 서버
- `docs/`: 개발 기록
- `index.html`: 초기 기획안

## 5. 내가 바꾼 것
강사 샘플의 3D 지도 기반을 제주 자연·미래산업 탐구 서비스로 확장했습니다. 연령별 학습 흐름, 관측값 연계, 미션·보상, 학급·보호자 기능과 앱 화면을 구현했습니다.

## 6. 배운 점
실제 데이터의 결측과 외부 API 오류를 고려한 설계, 웹·앱 연동, 인증과 저장 구조, 운영 배포 검증의 중요성을 경험했습니다.

2026-12-04 제출 시점 개발 보고: 웹 177건, 서버 60건, Flutter 41건 테스트 통과(총 278건). 운영 웹·API 배포 완료 보고. 실기기·물리 프린터 검증 및 Supabase 도입은 보류. Gemini 생성 응답 캡처 미확보.

## 7. 출처
- [강사 샘플 및 3D 지도 기반](https://github.com/lsy3709/jeju-hanbakwi)
- [공공데이터포털](https://www.data.go.kr/)
- [기상청 API허브](https://apihub.kma.go.kr/)
- [제주 정책보도](https://www.nabis.go.kr/etcDetailView.do?gbnCode=P50&menucd=50&poIdx=24026&refCode=50)
- [연합뉴스](https://www.yna.co.kr/view/AKR20261203071200056)
