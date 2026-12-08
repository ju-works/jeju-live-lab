"""Gemini 기능 도우미(채팅 아님) — 탐구 노트 · 자연 도감 · 궁금증 카드에 짧은 카드 하나를 만들어 줍니다.

원칙 (CLAUDE.md 3장)
- 키는 서버(api/.env 의 GEMINI_API_KEY)에만. 화면은 이 주소만 부릅니다.
- 화면이 보낸 '사실'(검토한 도감 문장 · 오늘 관측값) 안에서만 씁니다. 새 숫자 · 사실을 만들면 버립니다.
- 짧은 지시문 + 최소 문맥(친구 id · 주제 · 사실 4줄까지) + 짧은 JSON({title, body, tip}) + 낮은 출력 한도.
- 같은 요청은 기억해 두고(캐시) 다시 부르지 않습니다.
- 키가 없거나 시간 초과 · 오류 · 이상한 답이면 사실 문장으로 만든 정해진 카드(rule)를 돌려줍니다. 화면은 깨지지 않습니다.
- 아이 개인정보(닉네임 · 학급 코드 · 자유 글)는 받지 않습니다.
"""

import hashlib
import json
import logging
import re
from collections import OrderedDict

KINDS = ("note", "book", "wonder")
MAX_FACTS = 4
MAX_FACT = 160
LIMIT = {"title": 24, "body": 120, "tip": 60}
BANNED = ("명소", "포구", "가 볼 곳", "구매", "사세요", "할인", "광고", "http", "www.", "위험하니 나가지", "확실히 안전")
NO_TRIP = ("여행", "방문", "가 보세요", "가 봐", "찾아가")  # 관광 안내처럼 보이는 말(CLAUDE.md 1장)
log = logging.getLogger("uvicorn.error")
NUM = re.compile(r"\d+(?:\.\d+)?")

# 지시문은 짧게(120 단어 미만, 테스트로 확인)
SYSTEM = (
    "너는 제주 어린이 과학 앱의 짧은 글 도우미야. 초등 고학년이 읽기 쉬운 친근한 말투로 써. "
    "아래 '사실'에 있는 내용만 써. 새 사실, 숫자, 장소, 날짜를 만들지 마. 숫자는 사실에 있는 것만 그대로 써. "
    "어디에 가 보라거나 여행 이야기는 하지 마. 활동은 교실이나 집에서 하는 것만. '친구'는 말하는 캐릭터일 뿐 내용에 넣지 마. "
    '답은 JSON 하나만: {"title": "15자 안팎 제목", "body": "두 문장 이내 설명", "tip": "응원이나 관찰 팁 한 문장"}'
)
TASK = {
    "note": "오늘 관찰 기록을 짧게 정리하고 응원해 줘.",
    "book": "이 장을 한눈에 요약하고, 더 관찰할 점을 알려 줘.",
    "wonder": "이 궁금증에 대한 쉬운 설명 카드를 만들어 줘.",
}
# 친구 id → 짧은 주제(서버가 아는 것만, 모르면 '탐구 친구')
MASCOT = {
    "lighthouse": "등대(바다 길잡이)",
    "sprout": "새싹(한라산·숲)",
    "camellia": "동백꽃(관찰 기록)",
    "cosmos": "우주(밤하늘)",
    "droplet": "물방울(에너지·바이오)",
    "sumbi": "숨비(바다)",
    "sallang": "살랑(바람)",
    "gyul": "뀰(안내)",
    "banjjak": "반짝(우주)",
    "doldol": "돌돌(한라산)",
}
# 실패해도 늘 같은 글(정해진 카드)
TIP = {
    "note": "내일도 같은 시각에 재 보면 달라진 점이 보여!",
    "book": "오늘 제주 값과 이어서 한 번 더 살펴보자!",
    "wonder": "더 궁금하면 선생님께 같이 물어보자!",
}


def numbers(text: str) -> list[str]:
    return [n.rstrip("0").rstrip(".") if "." in n else n for n in NUM.findall(text)]


def clean(body: dict) -> tuple[str, str, str, list[str]]:
    kind = str(body.get("kind", ""))
    if kind not in KINDS:
        raise ValueError("kind 는 note · book · wonder 중 하나예요.")
    mascot = str(body.get("mascot", ""))[:20]
    topic = str(body.get("topic", "")).strip()[:40]
    facts = [str(f).strip()[:MAX_FACT] for f in (body.get("facts") or [])[:MAX_FACTS] if str(f).strip()]
    if not facts:
        raise ValueError("사실(facts)을 한 줄 이상 보내 주세요.")
    return kind, mascot, topic, facts


def prompt_of(kind: str, mascot: str, topic: str, facts: list[str]) -> str:
    lines = "\n".join(f"- {f}" for f in facts)
    return f"과제: {TASK[kind]}\n말하는 친구(말투만): {MASCOT.get(mascot, '탐구 친구')}\n주제: {topic}\n사실:\n{lines}"


def fallback(kind: str, topic: str, facts: list[str], reason: str) -> dict:
    """정해진 카드: 제목 = 주제, 설명 = 사실 앞 두 줄, 팁 = 종류별 고정 문장."""
    body = " ".join(facts[:2])
    if len(body) > LIMIT["body"]:
        body = body[: LIMIT["body"] - 1].rstrip() + "…"
    return {"mode": "rule", "reason": reason, "title": (topic or "오늘의 탐구")[: LIMIT["title"]], "body": body, "tip": TIP[kind]}


def check(reply: str, topic: str, facts: list[str]) -> dict | None:
    """AI 답이 규칙을 지키면 {title, body, tip}, 아니면 None."""
    match = re.search(r"\{.*\}", reply or "", re.S)
    if not match:
        return None
    try:
        data = json.loads(match.group(0))
    except json.JSONDecodeError:
        return None
    if not isinstance(data, dict):
        return None
    allowed = set(numbers(" ".join([topic, *facts])))
    out = {}
    for key, limit in LIMIT.items():
        text = data.get(key)
        if not isinstance(text, str) or not text.strip() or len(text.strip()) > limit:
            return None
        text = text.strip()
        if any(word in text for word in (*BANNED, *NO_TRIP)):
            return None
        if not set(numbers(text)) <= allowed:
            return None  # 사실에 없던 숫자
        out[key] = text
    return out


def gemini_call(api_key: str, model: str, timeout_ms: int = 15_000, max_tokens: int = 160, system: str = SYSTEM):
    """실제 Gemini 를 부르는 함수(테스트에서는 가짜 함수로 바꿉니다). system 을 바꾸면 다른 지시문으로도 씁니다."""

    def call(prompt: str) -> str:
        from google import genai
        from google.genai import types

        client = genai.Client(
            api_key=api_key,
            http_options=types.HttpOptions(timeout=timeout_ms, retry_options=types.HttpRetryOptions(attempts=1)),
        )
        response = client.models.generate_content(
            model=model,
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=system,
                temperature=0.3,
                max_output_tokens=max_tokens,
                response_mime_type="application/json",
            ),
        )
        return response.text or ""

    return call


_cache: OrderedDict[str, dict] = OrderedDict()


def helper(body: dict, call=None) -> dict:
    kind, mascot, topic, facts = clean(body)
    if not call:
        return fallback(kind, topic, facts, "키가 없어요")
    key = hashlib.sha256(json.dumps([kind, mascot, topic, facts], ensure_ascii=False).encode()).hexdigest()
    if key in _cache:
        _cache.move_to_end(key)
        return _cache[key]
    try:
        card = check(call(prompt_of(kind, mascot, topic, facts)), topic, facts)
    except Exception as error:  # 시간 초과 · 키 오류 · 한도 초과 → 정해진 카드 (키 값은 찍지 않음)
        log.warning("Gemini 도우미 실패: %s: %s", type(error).__name__, str(error)[:200])
        return fallback(kind, topic, facts, f"Gemini 오류 ({type(error).__name__})")
    if not card:
        return fallback(kind, topic, facts, "AI 답이 규칙에 맞지 않았어요")
    result = {"mode": "ai", "reason": "", **card}
    _cache[key] = result
    if len(_cache) > 256:
        _cache.popitem(last=False)
    return result
