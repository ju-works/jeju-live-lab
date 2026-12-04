// 서버 /now 가 돌려주는 "지금의 제주" 모양. 서버 api/services/hub.py 의 assemble() 과 같아야 합니다.
// 층이 null 이면 그 데이터를 받지 못한 것이고, 이유는 errors 에 있습니다.

export type Weather = {
  place: string;
  temp: number | null; // 기온 ℃
  wind: number | null; // 풍속 m/s
  wind_dir: number | null; // 풍향 도(북쪽이 0, 시계 방향)
  humidity: number | null; // 습도 %
  rain_1h: number | null; // 1시간 강수량 mm
  pty: number | null;
  pty_label: string | null; // 강수 형태: 없음 · 비 · 눈 …
  observed_at: string; // "2026-12-01 08:00"
  source: string;
  // 하늘 상태(초단기예보). 제주시 층에만 들어 있습니다. 1 맑음 · 3 구름많음 · 4 흐림
  sky_code?: number | null;
  sky_label?: string | null;
  sky_next?: { time: string; sky_code: number; sky_label: string | null; wind?: number | null; wind_dir?: number | null }[];
};

export type Sea = {
  station: string;
  tide_cm: number | null; // 실측 조위 cm
  tide_trend: "rising" | "falling" | "steady" | null; // 밀물 · 썰물
  tide_observed_at: string | null;
  tide_predicted: { at: string; tide_cm: number | null }[];
  water_temp: number | null; // 수온 ℃
  water_temp_observed_at: string | null;
  /** 네 관측소 수온(북: 제주·성산포, 남: 서귀포·모슬포). 받지 못한 곳은 null. */
  stations?: SeaStation[];
  source: string;
};

export type SeaStation = { code: string; name: string; side: "north" | "south"; lat: number; lon: number; water_temp: number | null; observed_at: string | null };

export type Sky = {
  sunrise: string | null; // "07:19"
  sunset: string | null;
  moonrise: string | null; // 그날 뜨지 않으면 null
  moonset: string | null;
  moon_age: number | null; // 달의 나이(일)
  source: string;
};

export type Iss = {
  lat: number;
  lon: number;
  altitude_km: number;
  velocity_kmh: number;
  sunlit: boolean;
  observed_at: string;
};

export type JejuNow = {
  updated_at: string;
  layers: {
    sea: Sea | null;
    coast: Weather | null;
    hallasan: (Weather & { height_m: number; note: string }) | null;
    sky: Sky | null;
    space: { iss: Iss; source: string } | null;
  };
  /** 기상청 API허브: 각 지점에서 따로 관측한 값. 데모 데이터에는 없을 수 있습니다. */
  observations?: {
    mountain_aws: { place: string; temp: number | null; wind: number | null; observed_at: string; source: string } | null;
    jeju_solar: { place: string; mj_m2: number | null; observed_at: string; source: string } | null;
    gosan_uv: { place: string; index: number | null; observed_at: string; source: string } | null;
  };
  /** null은 조회 실패·미설정, []는 조회 성공 후 제주 발표 내역 없음. */
  jeju_warnings?: { place: string; kind: string; level: string; issued_at: string }[] | null;
  errors: Record<string, string>;
  /** 데모 데이터일 때만 있습니다(public/demo/now.json, api/tools/make_demo.py 로 만든 실제 과거 응답). */
  demo?: { note: string; recorded: string };
};
