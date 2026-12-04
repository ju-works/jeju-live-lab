"""데이터 허브 — 여러 공공 API 를 모아 "지금의 제주" 한 덩어리로 만듭니다.

- 10분 동안은 다시 묻지 않습니다(속도 + 상대 서버 배려 + 하루 호출 한도).
- 한 곳이 실패해도 나머지는 그대로 돌려줍니다. 실패한 곳은 errors 에 적고 값은 None.
- 여러 곳을 동시에 부릅니다(하나씩 부르면 몇 초씩 늘어납니다).
"""

import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone

import httpx

from config import settings
from services import iss, kasi, khoa, kma, kma_hub
from services.places import COAST, COAST_GRID, HALLASAN, HALLASAN_GRID, KASI_LOCATION, SEA_STATION, SEA_TEMP_STATIONS

KST = timezone(timedelta(hours=9))
CACHE_SECONDS = 600
_cache: dict = {"at": 0.0, "value": None}


def hide_key(text: str) -> str:
    """오류 글에 키가 섞여 나오면 가립니다. (키를 화면·로그에 남기지 않기 위해)"""
    for key in (settings.data_go_kr_key, settings.kma_hub_key):
        if key:
            text = text.replace(key, "(키 가림)")
    return text


def build_jobs(http, key: str, now: datetime) -> dict:
    """이름 → 부를 함수. 테스트에서는 이 묶음을 가짜로 바꿔 끼웁니다."""
    date = now.strftime("%Y%m%d")
    jobs = {
        "coast": lambda: kma.fetch_ultra(http, key, COAST_GRID, now),
        "hallasan": lambda: kma.fetch_ultra(http, key, HALLASAN_GRID, now),
        "coast_sky": lambda: kma.fetch_ultra_fcst(http, key, COAST_GRID, now),
        "tide": lambda: khoa.fetch_tide(http, key, SEA_STATION["code"], date),
        "water_temp": lambda: khoa.fetch_water_temp(http, key, SEA_STATION["code"], date),
        "riseset": lambda: kasi.fetch_riseset(http, key, KASI_LOCATION, now),
        "moon": lambda: kasi.fetch_moon(http, key, now),
        "iss": lambda: iss.fetch_iss(http),
    }
    # 제주(DT_0004)는 위의 water_temp 를 같이 씁니다. 나머지 세 곳만 더 부릅니다.
    for st in SEA_TEMP_STATIONS:
        if st["code"] != SEA_STATION["code"]:
            jobs[f"water_temp_{st['code']}"] = lambda code=st["code"]: khoa.fetch_water_temp(http, key, code, date)
    if settings.kma_hub_key:
        hub_key = settings.kma_hub_key
        jobs.update({
            "mountain_aws": lambda: kma_hub.fetch_mountain_aws(http, hub_key),
            "jeju_solar": lambda: kma_hub.fetch_jeju_solar(http, hub_key, now),
            "gosan_uv": lambda: kma_hub.fetch_gosan_uv(http, hub_key, now),
            "jeju_warnings": lambda: kma_hub.fetch_jeju_warnings(http, hub_key),
        })
    return jobs


def sea_stations(results: dict) -> list[dict]:
    """네 관측소 수온. 받지 못한 곳은 water_temp 가 None(지어내지 않음)."""
    out = []
    for st in SEA_TEMP_STATIONS:
        w = results.get("water_temp" if st["code"] == SEA_STATION["code"] else f"water_temp_{st['code']}")
        out.append({**st, "water_temp": w["water_temp"] if w else None, "observed_at": w["observed_at"] if w else None})
    return out


def run_jobs(jobs: dict) -> tuple[dict, dict]:
    """모든 일을 동시에 실행합니다. (결과, 오류) — 하나가 실패해도 나머지는 계속합니다."""
    results, errors = {}, {}
    with ThreadPoolExecutor(max_workers=len(jobs)) as pool:
        futures = {name: pool.submit(job) for name, job in jobs.items()}
        for name, future in futures.items():
            try:
                results[name] = future.result()
            except Exception as error:  # 어느 API 든 실패하면 그 칸만 비웁니다
                results[name] = None
                errors[name] = hide_key(f"{type(error).__name__}: {error}")[:200]
    return results, errors


def assemble(results: dict, errors: dict, now: datetime) -> dict:
    """결과를 수직 사다리 모양(바다 → 해안 → 한라산 → 하늘 → 우주)으로 묶습니다."""
    tide, water = results.get("tide"), results.get("water_temp")
    sea = None
    if tide or water:
        sea = {
            "station": SEA_STATION["name"],
            "tide_cm": tide["tide_cm"] if tide else None,
            "tide_trend": tide["trend"] if tide else None,
            "tide_observed_at": tide["observed_at"] if tide else None,
            "tide_predicted": tide["predicted"] if tide else [],
            "water_temp": water["water_temp"] if water else None,
            "water_temp_observed_at": water["observed_at"] if water else None,
            "stations": sea_stations(results),
            "source": "국립해양조사원",
        }
    coast = results.get("coast")
    hallasan = results.get("hallasan")
    riseset, moon = results.get("riseset"), results.get("moon")
    sky = None
    if riseset or moon:
        sky = {**(riseset or {}), **(moon or {}), "source": "한국천문연구원"}
    return {
        "updated_at": now.isoformat(timespec="seconds"),
        "layers": {
            "sea": sea,
            "coast": {**coast, **(results.get("coast_sky") or {}), "place": COAST["name"], "source": "기상청"} if coast else None,
            "hallasan": {**hallasan, "place": HALLASAN["name"], "height_m": HALLASAN["height_m"],
                         "note": "정상 부근 좌표가 속한 5km 칸의 값", "source": "기상청"} if hallasan else None,
            "sky": sky,
            "space": {"iss": results["iss"], "source": "Where the ISS at"} if results.get("iss") else None,
        },
        "observations": {
            "mountain_aws": results.get("mountain_aws"),
            "jeju_solar": results.get("jeju_solar"),
            "gosan_uv": results.get("gosan_uv"),
        },
        "jeju_warnings": results.get("jeju_warnings"),
        "errors": errors,
    }


def get_now(force: bool = False) -> dict:
    """지금의 제주. 10분 안에 다시 부르면 저장해 둔 값을 줍니다."""
    if not force and _cache["value"] is not None and time.monotonic() - _cache["at"] < CACHE_SECONDS:
        return _cache["value"]
    now = datetime.now(KST)
    # 한 곳이 5초 넘게 답하지 않으면 그 칸은 포기합니다(화면이 오래 기다리지 않게).
    with httpx.Client(timeout=8, limits=httpx.Limits(max_keepalive_connections=0)) as http:
        results, errors = run_jobs(build_jobs(http, settings.data_go_kr_key, now))
    value = assemble(results, errors, now)
    # 모두 실패했으면 저장하지 않습니다(다음 요청에서 바로 다시 시도).
    if any(layer is not None for layer in value["layers"].values()) or any(value["observations"].values()) or value["jeju_warnings"] is not None:
        _cache.update(at=time.monotonic(), value=value)
    return value
