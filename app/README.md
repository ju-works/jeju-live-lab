# 제주 라이브랩 앱 (Flutter)

웹(`web/`) 화면을 앱으로 옮긴 것이에요. 오늘 제주 · 교과서 12장 · 데이터 일기 · 놀이 · 선생님.
3D 제주는 웹의 `/embed/jeju3d` 를 앱 안에 끼워 넣어(웹뷰) 보여 줘요.
그래서 **서버(8100)와 웹(3100)이 먼저 켜져 있어야** 해요.

## 처음 한 번만
- Flutter, Android Studio(에뮬레이터 포함), Chrome 이 깔려 있어야 해요. `flutter doctor` 로 확인
  (Visual Studio 경고는 Windows 데스크톱 앱용이라 무시해도 돼요)
- 안드로이드 빌드에 NDK 28.2 가 필요해요. 없다고 나오면:
  ```
  %LOCALAPPDATA%\Android\sdk\cmdline-tools\latest\bin\android.exe sdk install ndk/28.2.13676358
  ```
- 주소 설정 파일 두 개를 만들어요 (`env.example.json` 을 복사, git 에는 안 올라가요)
  - `env.json` — 에뮬레이터용. 에뮬레이터 안에서 내 컴퓨터는 `10.0.2.2` 예요
    ```json
    { "API_URL": "http://10.0.2.2:8100", "WEB_URL": "http://10.0.2.2:3100", "DEMO": "" }
    ```
  - `env.chrome.json` — 크롬용. 크롬은 내 컴퓨터 안이라 `localhost`
    ```json
    { "API_URL": "http://localhost:8100", "WEB_URL": "http://localhost:3100", "DEMO": "" }
    ```

## 실행 순서 (창을 4개 열어요, 저장소 맨 위 폴더에서)

**1. 서버 (포트 8100)**
```
cd api
.venv\Scripts\python -m uvicorn main:app --reload --port 8100
```

**2. 웹 (포트 3100)**
```
cd web
npm run dev -- -p 3100
```

**3. 에뮬레이터 켜기**
```
flutter emulators
flutter emulators --launch Medium_Phone_API_37.0
```
다 켜지면(잠금 화면이 보이면) 아래 두 줄로 에뮬레이터의 `localhost` 를 내 컴퓨터로 이어 줘요.
앱 안의 웹 화면(3D · 연구소)이 서버를 `localhost:8100` 으로 부르기 때문이에요. 에뮬레이터를 다시 켤 때마다 해요.
```
%LOCALAPPDATA%\Android\sdk\platform-tools\adb reverse tcp:8100 tcp:8100
%LOCALAPPDATA%\Android\sdk\platform-tools\adb reverse tcp:3100 tcp:3100
```

**4. 앱 실행**
```
cd app
flutter pub get
flutter run --dart-define-from-file=env.json
```
크롬으로 볼 때:
```
flutter run -d chrome --dart-define-from-file=env.chrome.json
```

## 확인 명령
```
cd app
flutter analyze
flutter test
```

## 문제가 생기면
| 보이는 것 | 이유와 해결 |
|---|---|
| 에뮬레이터가 `offline` 이고 안 켜짐 | 예전에 켜 둔 에뮬레이터가 멈춘 것. 에뮬레이터 창을 닫거나(작업 관리자에서 `emulator`, `qemu-system` 끝내기) 다시 켜기 |
| `NDK ... did not install` 로 빌드 실패 | 위 "처음 한 번만"의 NDK 설치 명령 |
| 3D 칸이 "3D 화면을 준비하는 중이에요..." 에서 멈춤 | 웹 개발 서버가 `10.0.2.2` 를 막는 것. `web/next.config.ts` 의 `allowedDevOrigins` 에 `10.0.2.2` 가 있는지 확인, 웹을 다시 켜기 |
| 앱 안 웹 화면(연구소 등)의 값이 계속 "…" | 위 `adb reverse` 두 줄을 안 한 것 |
| 아무 값도 없이 "데모" 로 뜸 | 서버(8100)가 꺼져 있거나 주소가 틀림. `env.json` 확인 |
| 안드로이드에서 서버에 못 닿음 | `android/app/src/main/AndroidManifest.xml` 에 INTERNET 권한과 `usesCleartextTraffic="true"`(개발용 http 허용)가 있어야 해요. 실제 배포(https) 때는 cleartext 를 빼도 돼요 |
