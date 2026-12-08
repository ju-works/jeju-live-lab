# 그림 카드 슬롯 (Claude 로 만든 그림 넣는 곳)

1. 그림을 `<슬롯>.webp` 이름으로 **두 곳**에 넣어요: `web/public/art/` 와 `app/assets/art/`
2. `web/src/data/art.json` 의 `ready` 에 슬롯 이름을 적고, 같은 파일을 `app/assets/data/art.json` 으로 복사해요.
3. `npx vitest run` (web) 이 두 곳에 파일이 다 있는지, 두 목록이 같은지 검사해요.

그림이 없으면 지금 그림(도감 svg)이나 이모지로 보여서, 아직 안 넣어도 화면은 그대로예요.

| 슬롯 | 쓰는 곳 | 권장 크기 |
|---|---|---|
| `chapter-<장 id>` (12개) | 도감 카드 · 장 화면 위 그림 | 960×600 (8:5) |
| `wonder-<장 id>` (12개) | 궁금증 카드 | 640×400 (8:5) |
| `note-sky-<sunny·cloudy·overcast·rain·snow>` | 탐구 노트 일기 카드 | 256×256 |
| `note-play-<windmill·iss>` | 탐구 노트 놀이 기록 | 256×256 |
| `banner-research-<energy·space·earth·bio>` | 미래 연구소 탭 배너 | 1920×640 (3:1) |

장 id: haenyeo-tide, offshore-wind, basalt-holes, stone-wall, spring-water, oreum, gotjawal, solar-island, korean-fir, canopus, iss-over-jeju, small-satellite
5인방(숨비 · 살랑 · 뀰 · 반짝 · 돌돌) 그림은 `public/crew/` 그대로 써요(여기서 바꾸지 않음).
