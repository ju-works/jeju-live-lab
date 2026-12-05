# 이미지 교체·신규 제작 대상 목록

기준: 현재 `my-jeju` 브랜치의 웹·Flutter 에셋과 사용 컴포넌트. 공식 마스코트 12종 프로필(`crew/`, `crew_face_*`)은 제외했다. 이미지 생성·교체·UI 수정은 하지 않았다.

## 표시 규칙 요약

| 사용처 | 원본 규격 | 실제 표시 | 표시 방식 | 판정 |
|---|---:|---:|---|---|
| `ArtCard` 일반 카드 | WebP별 상이(아래 목록) / SVG 320×200 (16:10) | 카드 폭에 맞춘 16:10 또는 지정 높이 | 웹 `object-contain`, 내부 `.art-img` 여백 가능 | 그림 교체 후보 |
| 이야기 카드 | SVG 320×200 | 일반 16:10, 상세 2:1 | `object-cover` | 기존 그림 유지·교체 후보 |
| 놀이터 상단 배너 | `banner-playground.webp` 1670×941 (약 16:9) | 모바일 `90–150px` 높이, PC 동일 배너 영역 | 웹 `ArtCard` + `object-contain`; 앱 `ArtSlot` + `BoxFit.contain` | 좌우 여백 확인 필요, 신규 배너 권장 16:9 |
| 연구소 배너 | `banner-*.webp` 1672×941, 우주 1254×1254 | 모바일 115–200px, PC 최소 128px | `object-contain` | 우주 배너 비율 통일 권장 |
| Flutter `ArtSlot` | WebP/SVG 동일 원본 | 화면별 고정·반응형 박스 | `BoxFit.contain` | 웹·앱 공용 |
| 미션 카드 | SVG 320×200 | 일반 16:10, compact 높이 100–160px | `object-contain` | 여백을 고려해 안전 영역 제작 |

## 1. 오늘의 제주 이야기 / 관측 카드

| 화면·기능 | 카드·파일 | 원본 | 실제 표시 | 상태 | 공용·재활용 |
|---|---|---:|---|---|---|
| `/map` 이야기 카드 | `web/public/missions/e01~e08.svg`, `s01~s08.svg`, `l01~l02.svg`, `b01~b02.svg` | 각 320×200 | 카드 16:10, 상세 2:1 | 교체 후보(20종) | Flutter는 웹 화면 또는 동일 주제 카드에서 재사용 가능 |
| 상세 음성·관측값 | 위 동일 파일 | 동일 | `object-cover` 상세 상단 | 유지 | 공용 |
| 그림 추가 예정 | `ArtCard` fallback 영역 | 없음 | 슬롯 박스 크기 유지 | 신규 제작 예정 | 슬롯별 1회 제작 |

미션 파일 목록: `e01-wind-friend`, `e02-blow-pinwheel`, `e03-turbine-spinning`, `e04-wind-direction`, `e05-next-hour-wind`, `e06-double-wind`, `e07-daylight-hours`, `e08-cloud-solar`, `s01-find-iss`, `s02-iss-where`, `s03-iss-speed`, `s04-moon-shape`, `s05-moonrise`, `s06-stars-after-sunset`, `s07-why-not-fall`, `s08-hallasan-vs-space`, `l01-hallasan-colder`, `l02-tide-in-out`, `b01-sun-hat`, `b02-plant-shield`.

## 2. 제주 자연 도감·궁금증

| 화면·기능 | 파일 | 원본 | 실제 표시 | 상태 | 공용·재활용 |
|---|---|---:|---|---|---|
| `/jeju`, `/jeju/[id]` 도감 카드 | `web/public/art/chapter-*.webp` 12종, 각 약 417/418×313/314 | 4:3 근사 | 목록 16:10, 오늘 카드 반응형 16:10 | 교체 후보 | Flutter `app/assets/art/chapter-*.webp` 공용 |
| 도감 fallback·궁금증 | `web/public/jeju/*.svg` 12종 | 320×200 | `ArtCard` 16:10 | 유지 또는 WebP 교체 | 앱 `assets/jeju/*.svg` 공용 |
| 궁금증 카드 | `WonderBox`가 `chapter-*` 슬롯 사용 | 위와 동일 | 16:10 | 교체 후보 | 공용 |

도감 파일: `basalt-holes`, `canopus`, `gotjawal`, `haenyeo-tide`, `iss-over-jeju`, `korean-fir`, `offshore-wind`, `oreum`, `small-satellite`, `solar-island`, `spring-water`, `stone-wall`.

## 3. 미래 연구소

| 화면·기능 | 파일 | 원본 | 실제 표시 | 상태 | 공용·재활용 |
|---|---|---:|---|---|---|
| `/labs` 연구소 상단 | `art/banner-energy.webp`, `banner-bio.webp` 1672×941; `banner-space.webp` 1254×1254; earth는 `banner-playground`/미션 fallback 경로 | 16:9 또는 1:1 | 모바일 115–200px, PC 최소 128px | 교체 후보 | Flutter 공용 |
| 연구소 보조 카드 | `cards/lab-energy.svg`, `lab-space.svg`, `lab-bio.svg` | 320×200 | 카드 16:10 | 교체 후보 | Flutter 공용 |
| 연구소 미션 썸네일 | `missions/*.svg` | 320×200 | 64×40(16:10) | 유지·중복 활용 | 공용 |

## 4. 오늘의 도전

| 화면·기능 | 파일 | 원본 | 실제 표시 | 상태 | 공용·재활용 |
|---|---|---:|---|---|---|
| 미션 목록·상세 | `missions/*.svg` 20종 | 320×200 | 목록 16:10, compact 100–160px | 교체 후보 | 웹·앱 주제 공용 |
| 시작·완료 상태 | `art/challenge-start.webp`, `challenge-complete.webp` 각 1026×766 | 4:3 근사 | `ArtCard` 반응형 | 교체 후보 | Flutter 공용 |
| 완료 카드 fallback | `cards/challenge-flag.svg` | 320×200 | 카드 16:10 | 유지 또는 교체 | 공용 |

## 5. 놀이터

| 화면·기능 | 파일 | 원본 | 실제 표시 | 상태 | 공용·재활용 |
|---|---|---:|---|---|---|
| `/play` 상단 배너 | `art/banner-playground.webp` 1670×941 | 모바일 `h-[90–150px]`, PC 동일 박스 | `object-contain` / 앱 `BoxFit.contain` | 교체 후보; 좌우 빈 공간 확인 | 웹·Flutter 공용 |
| 풍차·ISS·탐구·도전·연구소 카드 | `play/windmill.svg`, `iss.svg`, `diary.svg`, `missions.svg`, `labs.svg` 각 320×200 | 16:10 | 큰 카드 `object-contain`, 작은 카드 16:10 | 교체 후보 | 공용 |
| 앱 추가 놀이 | `app/assets/play/water.svg`, `tide.svg`, `sky.svg`, `sat.svg`, `pair.svg`, `move.svg`, `bio.svg` | SVG viewBox 확인 필요(동일 계열) | `ArtSlot` `BoxFit.contain` | 교체 후보 | 앱 전용 원본 |

일반 카드 내부 여백은 `object-contain`으로 인해 그림 자체의 빈 캔버스가 그대로 보인다. 새 그림은 320×200 안전 영역 안에 핵심 피사체를 가장자리에서 최소 16px 이상 띄워 제작한다.

## 6. 나의 탐구 노트

| 화면·기능 | 파일 | 원본 | 실제 표시 | 상태 | 공용·재활용 |
|---|---|---:|---|---|---|
| 시작·관찰·작성·완료·모음 | `art/diary-observe.webp`, `diary-write.webp`, `diary-complete.webp`, `diary-collection.webp` 각 1026×766 | 4:3 근사 | 작은 상태 카드 56×40~112×80, 모음 112×80 | 교체 후보 | 웹·Flutter 공용 |
| 일기 하늘·예측 카드 | `cards/diary-sky.svg`, `diary-wind.svg`, `diary-predict.svg`, `diary-graph.svg`, `diary-empty.svg` 각 320×200 | 16:10 | 정사각형 축소 또는 카드 16:10 | 교체 후보 | 공용 |
| 그림 추가 예정 | `cards/loading.svg`, `no-data.svg` | 320×200 | 상태 카드 | 유지 | 공용 |

## 7. 교사·보호자·체험학습

| 화면·기능 | 파일 | 원본 | 실제 표시 | 상태 | 공용·재활용 |
|---|---|---:|---|---|---|
| 교사 수업·큰 화면·활동지 | `cards/teacher-class.svg`, `teacher-bigscreen.svg`, `teacher-worksheet.svg` 각 320×200 | 16:10 | 카드 폭 기준 16:10 | 교체 후보 | 웹·Flutter 공용 |
| 가족 함께 보기·체험학습 | `cards/family-together.svg`, `trip-ready.svg`, `trip-weather.svg` 각 320×200 | 16:10 | 카드 16:10 | 교체 후보 | 웹·Flutter 공용 |

## 8. 보물 상자·대표 배너·기타

| 화면·기능 | 파일 | 원본 | 실제 표시 | 상태 | 공용·재활용 |
|---|---|---:|---|---|---|
| 보물 상자 | 전용 대형 그림 없음; `diary-collection.webp`, 귤 아이콘·캐릭터 사용 | 1026×766 또는 아이콘 | 112×80 및 작은 아이콘 | 유지 / `diary-collection` 교체 후보 | 공용 |
| 홈·대표 배너 | `banner-energy.webp`, `banner-space.webp`, `banner-bio.webp`, `banner-playground.webp` | 위 규격 | 홈 카드 16:10, 배너 반응형 | 교체 후보 | 공용 |
| 대기·빈 상태 | `cards/loading.svg`, `no-data.svg`, `diary-empty.svg` | 320×200 | 카드 16:10 | 유지 | 공용 |
| 기존 바람귤 표시 영역 | `crew/*.png`, `crew_face_*` | 캐릭터 원본 | `object-contain`/`BoxFit.contain` | 공식 12종 적용 완료, 본 목록 제외 | 공용 |

## 중복 제거 후 제작 수량

- 교체 후보 고유 슬롯: **약 61개** (WebP 22 + 미션 20 + 도감 SVG 12 + 공용 카드·놀이 SVG 7 전후; 동일 파일의 웹·앱 복제는 1개로 계산)
- 신규 제작 예정 슬롯: **별도 빈 슬롯 0개 확인**. 현재 `ArtCard` fallback·`loading`·`no-data`는 이미 구현되어 있어 그림은 추후 파일 교체 방식이다.
- 우선 제작 권장: `banner-playground.webp`(좌우 여백), `banner-space.webp`(정사각형 비율), 일반 320×200 SVG 카드군.

## 대표 배너·기존 바람귤 이미지 교체 대상 슬롯

아래는 포트폴리오용 대표 화면과 정적 그림 안에 기존 바람귤이 포함됐을 가능성이 있어 우선 확인할 슬롯이다. 이미지 자체는 수정하지 않았으며, 원본을 확인한 뒤 교체 파일을 별도로 제작한다.

| 우선 | 원본 경로 | 사용 화면·위치 | 현재 표시 비율 | 권장 교체 방향 | 상태 |
|---|---|---|---|---|---|
| 1 | `web/public/art/banner-playground.webp` · `app/assets/art/banner-playground.webp` | 놀이터 상단 대표 배너 | 배너 박스, 약 16:9 | 바람 주제 살랑 중심, 핵심 그림을 중앙 안전 영역에 배치 | 교체 후보 |
| 2 | `web/public/art/banner-energy.webp` · `app/assets/art/banner-energy.webp` | 홈·에너지 연구소·연구소 링크 카드 | 배너 16:9 / 카드 8:5 | 에너지 안내는 살랑, 대표 안내 요소는 우주 보조 | 교체 후보 |
| 3 | `web/public/art/banner-space.webp` · `app/assets/art/banner-space.webp` | 홈·우주 연구소 | 원본 1:1, 표시 박스는 반응형 | 우주 중심, 정사각형 원본을 유지하거나 16:9 새 원본 제작 | 교체 후보 |
| 4 | `web/public/art/banner-bio.webp` · `app/assets/art/banner-bio.webp` | 홈·바이오 연구소 | 배너 16:9 / 카드 8:5 | 바이오 주제는 바이오, 대표 안내가 필요하면 우주 보조 | 교체 후보 |
| 5 | `web/public/art/challenge-start.webp`, `challenge-complete.webp` 및 동일 Flutter 경로 | 오늘의 도전 시작·완료 카드 | 원본 약 4:3, 표시 반응형 | 우주 또는 해당 도전 주제 캐릭터로 교체 검토 | 교체 후보 |
| 6 | `web/public/play/*.svg` 및 `app/assets/play/*.svg` | 놀이터 풍차·ISS·탐구·도전·연구소 카드 | 16:10 | 풍차=살랑, ISS=우주, 바다=숨비, 바이오=바이오 우선 | 정적 원본 확인 필요 |
| 7 | `web/public/missions/*.svg` 및 `app/assets/jeju/*.svg` | 오늘의 도전·자연 도감 주제 카드 | 16:10 | 화면 주제에 맞는 공식 캐릭터로 교체 검토 | 정적 원본 확인 필요 |

### 캐릭터 권장 매핑

| 주제 | 1순위 | 대체 |
|---|---|---|
| 대표 안내·범용 | 우주 | 뀰 |
| 바람·에너지·풍차 | 살랑 | 우주 |
| 우주·ISS·달 | 우주 | 별이 |
| 바다·밀물·해녀 | 숨비 | 물방울 |
| 한라산·자연 도감 | 한라 | 새싹 |
| 바이오·식물·자외선 | 물방울 | 새싹 |

`web/public/crew/`, `crew_face_*`, Flutter 공식 마스코트 원본은 이미 12종 공통 매핑이 적용된 프로필 자산이므로 이 교체 목록에서 제외한다. 정적 그림 속 바람귤은 원본 확인 후에만 교체하며, 임의 재생성하지 않는다.

## 원본 추출 범위

`image_replacement_reference.zip`에는 위 목록의 웹 `public/art`, `public/cards`, `public/play`, `public/missions`, `public/jeju`와 Flutter `app/assets/art`, `app/assets/images/cards`, `app/assets/play`, `app/assets/jeju`를 웹·앱 폴더로 분리해 담았다. `crew` 및 `crew_face_*`는 제외했다.

## 최신 그림카드 슬롯(2026-12-05)

최근 추가된 `TopicCardCatalog` 슬롯은 이미지 파일이 아직 없는 신규 제작 대상이다. 모두 기존 카드 컨테이너 비율 `8:5`로 표시되며, 웹·Flutter 공용 원본을 만들 때 동일한 슬롯명을 유지한다.

| 메뉴 | 슬롯 수 | 슬롯명 | 권장 비율 | 상태 |
|---|---:|---|---|---|
| 자연 도감 | 6 | `catalog-jeju-sea`, `gotjawal`, `oreum`, `hallasan`, `sky`, `spring` | 8:5 | 신규 |
| 미래 연구소 | 8 | `catalog-energy-*`, `space-*`, `earth-*`, `bio-*` | 8:5 | 신규 |
| 오늘의 도전 | 4 | `catalog-challenge-energy`, `space`, `earth`, `bio` | 8:5 | 신규 |
| 놀이터 | 6 | `catalog-play-windmill`, `iss`, `sky`, `water`, `bio`, `pair` | 8:5 | 신규 |
| 보물 상자 | 4 | `catalog-treasure-challenge`, `note`, `prediction`, `streak` | 8:5 | 신규 |
| 교사·보호자 | 4 | `catalog-teacher-observe`, `predict`, `outdoor`, `family` | 8:5 | 신규 |

신규 슬롯 합계는 **32개**이며, 현재는 `ArtCard` 공란 영역만 표시한다. 공식 마스코트 프로필과 이미 공식 캐릭터 매핑이 적용된 활동 일러스트는 신규 제작 수량에서 제외한다.
