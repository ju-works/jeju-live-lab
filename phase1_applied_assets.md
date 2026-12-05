# 제주 라이브랩 1차 이미지 적용·잔여 목록

기준 브랜치: `my-jeju`  
적용 커밋: `0d6588e`  
원칙: 공식 마스코트 프로필은 제외. ZIP의 `review/` 미승인 후보는 적용하지 않음.

## 적용된 이미지

| ZIP 원본 | 적용 슬롯·경로 | 사용 화면 | 상태 |
|---|---|---|---|
| `cards/observation-d-wall.webp` | `web/public/art/diary-observe.webp`<br>`app/assets/art/diary-observe.webp` | 나의 탐구 노트 관찰 카드 | 기존 이미지 교체 |
| `cards/forest-humidity.webp` | `web/public/art/forest-humidity.webp`<br>`app/assets/art/forest-humidity.webp` | 자연 도감·궁금증 `곶자왈` | 신규 슬롯 매핑 |
| `cards/renewable-energy.webp` | `web/public/art/lab-energy.webp`<br>`app/assets/art/lab-energy.webp` | 자연 도감·궁금증 `바다 위 풍차/에너지` | 신규 슬롯 매핑 |
| `cards/moon-observation.webp` | `web/public/art/moon-observation.webp`<br>`app/assets/art/moon-observation.webp` | 자연 도감·궁금증 `작은 위성/우주` | 신규 슬롯 매핑 |
| `cards/night-harbor.webp` | `web/public/art/night-harbor.webp`<br>`app/assets/art/night-harbor.webp` | 자연 도감·궁금증 `노인성·밤하늘` | 신규 슬롯 매핑 |
| `cards/weather-alert.webp` | `web/public/art/weather-alert.webp`<br>`app/assets/art/weather-alert.webp` | manifest 등록 완료, 화면 매핑 대기 | 자산만 등록 |

## 공통 행동 일러스트 적용

기존 공용 SVG를 재사용해 자연 도감 `해 보기` 단계에 적용했습니다.

- `web/public/cards/step-observe.svg`
- `web/public/cards/step-predict.svg`
- `web/public/cards/step-wow.svg`
- `web/public/cards/step-name.svg`

사용 위치: `web/src/components/ChapterView.tsx`  
배치: 단계 수에 따라 1열, 2열, 3열 자동 배치. 모바일은 1열로 전환되어 잘림을 줄임.

## 수정된 참조 코드

- `web/src/lib/art.ts`: 승인 이미지 주제 매핑과 슬롯 목록
- `web/src/components/WonderBox.tsx`: 궁금증 카드 이미지 매핑
- `web/src/components/ChapterView.tsx`: 오늘 한 장 상세 및 해 보기 행동 카드
- `web/src/app/jeju/page.tsx`: 오늘·이야기 카드 이미지 매핑
- `web/src/data/art.json`, `app/assets/data/art.json`: 준비된 슬롯 동기화

## 남은 항목

1. `weather-alert.webp`를 실제 `trip-weather` 카드 화면에 연결할지 결정 필요.
2. ZIP `previous/research/` 8종은 기존 연구소·API 카드와 주제별 대조 후 적용.
3. ZIP `previous/alternatives/` 4종은 놀이터 화면별 승인 여부 확인 후 적용.
4. ZIP `previous/activity-reference/` 4종은 체험학습·교사 화면 매핑 후 적용.
5. ZIP `review/` 후보 2종(`airport-weather`, `market-food`)은 승인 전 적용 금지.
6. 기존 정적 SVG 미션·놀이 카드 중 옛 바람귤 포함 여부는 원본별 시각 검토 필요.
7. Flutter 해 보기 단계 레이아웃은 이번 작업에서 수정하지 않음.

## 옛 바람귤·미교체 그림 카드 목록

정적 원본은 임의 수정하지 않고, 교체 후보 파일명만 기록한다.

| 주제 | 경로 | 파일 |
|---|---|---|
| 오늘의 도전 | `web/public/missions/`, `app/assets/missions/` | `e01-wind-friend.svg`~`e08-cloud-solar.svg`, `s01-find-iss.svg`~`s08-hallasan-vs-space.svg`, `l01-hallasan-colder.svg`, `l02-tide-in-out.svg`, `b01-sun-hat.svg`, `b02-plant-shield.svg` |
| 놀이터 | `web/public/play/`, `app/assets/play/` | `windmill.svg`, `iss.svg`, `diary.svg`, `missions.svg`, `labs.svg`, `water.svg`, `tide.svg`, `sky.svg`, `sat.svg`, `pair.svg`, `move.svg`, `bio.svg` |
| 자연 도감 fallback | `web/public/jeju/`, `app/assets/jeju/` | `basalt-holes.svg`, `canopus.svg`, `gotjawal.svg`, `haenyeo-tide.svg`, `iss-over-jeju.svg`, `korean-fir.svg`, `offshore-wind.svg`, `oreum.svg`, `small-satellite.svg`, `solar-island.svg`, `spring-water.svg`, `stone-wall.svg` |
| 교사·체험학습 | `web/public/cards/`, `app/assets/images/cards/` | `teacher-class.svg`, `teacher-bigscreen.svg`, `teacher-worksheet.svg`, `family-together.svg`, `trip-ready.svg`, `trip-weather.svg` |

추가 제작 필요: 위 SVG 중 실제 바람귤이 포함된 컷의 공식 캐릭터 교체본, 아직 이미지가 없는 `catalog-*` 신규 슬롯, Flutter 해 보기 화면의 동일 카드 캡처·미세 조정. `review/airport-weather.webp`, `review/market-food.webp`는 적용 보류.

## 검증

- 웹 TypeScript 통과
- 웹 ESLint 통과
- 관련 Vitest 20개 통과
- Flutter 실행·화면 검증은 미실행

## 2차 해 보기 행동 일러스트

`jeju_try_activity_cards_32.zip`의 기본 16종·자연 응용 16종을 웹과 Flutter 공용 경로에 추가하고, 실제 단계 문장 키워드에 따라 재사용 매핑했다. review 후보나 기존 마스코트 프로필은 변경하지 않았다.

- 웹: `web/public/cards/activity/*.webp`
- Flutter: `app/assets/images/cards/activity/*.webp`
- 매핑: `web/src/components/ChapterView.tsx`, `app/lib/screens/chapters_screen.dart`
- Flutter 자산 등록: `app/pubspec.yaml`
