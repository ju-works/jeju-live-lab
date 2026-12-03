# Vercel 배포 (웹만, 데모 모드)

> 2026-12-02 작성. 필요할 때만 읽습니다.

지금 Vercel 프로젝트(`ju-0410/jeju-live-lab`)는 저장소 맨 위의 `index.html`(기획안)만 보여 줍니다.
웹앱(`web/`)을 올리려면 Vercel 화면에서 **두 가지만** 바꿉니다. 서버(`api/`)는 아직 올리지 않으므로 데모 데이터로 보여 줍니다.

## 1. Vercel 화면에서 바꿀 것 (한 번만)
1. vercel.com → `jeju-live-lab` 프로젝트 → **Settings → Build and Deployment**
   - **Root Directory** 를 `web` 으로 바꾸고 저장 (Framework 는 Next.js 로 자동 인식)
2. **Settings → Environment Variables**
   - 이름 `NEXT_PUBLIC_DEMO`, 값 `1`, 환경 Production · Preview 모두 체크 → 저장
   - 이름 `ADULT_PIN`, 값 = 어른 메뉴(선생님 · 보호자) 비밀번호 → 저장. `NEXT_PUBLIC_` 을 붙이지 않아서 화면 코드에는 안 들어가요. 없으면 기본 `0000` 으로 들어가요(시연용, 실제로 쓸 때는 꼭 넣어요)
3. **Deployments** → 맨 위 배포의 `…` → **Redeploy**

## 2. 확인할 것
- https://jeju-live-lab.vercel.app 에 웹앱 홈이 뜨고, 모든 화면 위에 "데모 화면이에요" 띠가 보임
- 기획안은 https://jeju-live-lab.vercel.app/plan.html 로 계속 볼 수 있음 (`web/public/plan.html` 은 맨 위 `index.html` 의 복사본. 기획안을 고치면 둘 다 고침)
- 데모 데이터는 2026-12-01 실제 응답(`web/public/demo/now.json`). 학급 코드 · 데이터 일기 모으기처럼 서버가 필요한 기능은 데모에서 "이 기기에만 저장"으로 동작

## 3. 서버(api/) 배포 — 2026-12-03 완료
- Vercel 프로젝트 `ju-0410/jeju-live-lab-api`, 주소 https://jeju-live-lab-api.vercel.app (`cd api` → `npx vercel deploy --prod`)
- 키는 Vercel 환경변수에만: `DATA_GO_KR_KEY` · `GEMINI_API_KEY` · `GEMINI_MODEL` · `ALLOWED_ORIGINS`. `api/.vercelignore` 로 `.env` 는 올리지 않음
- 학급 코드 DB 는 Vercel 에서 `/tmp/classes.db`(서버가 다시 켜지면 비워짐 — 시연용). 오래 두려면 외부 DB 필요
- 웹 Vercel 프로젝트에 연결하려면: `NEXT_PUBLIC_DEMO` 지우고 `NEXT_PUBLIC_API_URL` 에 위 주소 → Redeploy (아직 안 함, main 배포라 사용자 확인 후)

### (예전 메모)
- 서버는 Python(FastAPI)이라 Render · Railway · Fly.io 같은 곳에 따로 올림. 키는 그곳의 환경변수에만 (`DATA_GO_KR_KEY`, `GEMINI_API_KEY`)
- 서버의 `ALLOWED_ORIGINS` 에 `https://jeju-live-lab.vercel.app` 추가
- Vercel 의 `NEXT_PUBLIC_DEMO` 를 지우고 `NEXT_PUBLIC_API_URL` 에 서버 주소를 넣은 뒤 Redeploy
