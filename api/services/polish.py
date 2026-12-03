"""Gemini 말투 다듬기 (CLAUDE.md 3장 · docs/ai.md).

AI 는 사실을 만들지 않습니다. 웹이 눈높이 문장 사전(검토한 문장)에서 고르고 오늘 값으로 숫자를 채운 카드를 보내면,
AI 는 그 문장의 말투만 그 나이에 맞게 다듬습니다. 서버는 AI 답을 그대로 믿지 않고 검사합니다.

검사 (하나라도 어기면 그 카드는 원래 문장으로)
- JSON 모양 · 보낸 카드 id 만
- 숫자: 답에 나온 숫자는 모두 원래 문장에 있던 숫자여야 함(새 숫자 금지), 원래 숫자는 빠지면 안 됨
- 길이: 원래의 1.6배 이하, 금지어 · 주소(링크) 없음
키가 없거나, 시간 초과·오류·이상한 답이면 원래 문장을 그대로 돌려줍니다(앱은 AI 없이도 완전히 동작).
아이 개인정보(닉네임 포함)는 받지도 보내지도 않습니다.
"""

import hashlib
import json
import logging
import re
from collections import OrderedDict

AGE_GUIDE = {
    "k": "만 5세 유치원 아이. 아주 짧고 다정한 말, 의성어·의태어, 한 문장에 한 가지 생각.",
    "g12": "초등 1~2학년. 쉬운 낱말, 짧은 문장, 다정한 말투.",
    "g34": "초등 3~4학년. 관찰을 부추기는 말투, 쉬운 과학 낱말은 그대로.",
    "g5": "초등 5학년. 또렷하고 차분한 말투, 수와 단위를 정확히.",
}
MAX_CARDS = 12
MAX_TEXT = 300
BANNED = ("명소", "포구", "가 볼 곳", "구매", "사세요", "할인", "광고", "http", "www.", "위험하니 나가지", "확실히 안전")
log = logging.getLogger("uvicorn.error")  # 서버 창에 보이게
NUM = re.compile(r"\d+(?:\.\d+)?")

PROMPT = """너는 제주 어린이 과학 웹앱의 말투 다듬기 도우미야.
아래 카드 문장들은 선생님이 검토한 문장이고, 숫자는 오늘 실제 관측값이야.
할 일: 각 문장을 [{age}]에게 맞는 말투로 조금 더 자연스럽고 다정하게 다듬어.
규칙:
- 사실·숫자·단위를 바꾸거나 새로 만들지 마. 문장에 있는 숫자는 그대로 모두 남겨.
- 새 정보(장소, 날짜, 기록, 이유)를 덧붙이지 마. 모르는 것은 쓰지 마.
- 길이는 원래 문장과 비슷하게. 이모지는 원래 있던 것만.
- 답은 JSON 하나만: {{"items": [{{"id": "카드 id", "text": "다듬은 문장"}}]}}
카드:
{cards}"""


def numbers(text: str) -> list[str]:
    return [n.rstrip("0").rstrip(".") if "." in n else n for n in NUM.findall(text)]


def check(original: str, polished: object) -> str | None:
    """다듬은 문장이 규칙을 지키면 그 문장, 아니면 None."""
    if not isinstance(polished, str):
        return None
    text = polished.strip()
    if not text or len(text) > max(40, int(len(original) * 1.6)):
        return None
    if any(word in text for word in BANNED):
        return None
    if sorted(numbers(text)) != sorted(numbers(original)):
        return None  # 숫자를 새로 만들거나 빼면 버림
    return text


def parse_reply(reply: str, cards: dict[str, str]) -> dict[str, str]:
    """AI 답(JSON) → 통과한 카드만 {id: 문장}."""
    match = re.search(r"\{.*\}", reply or "", re.S)
    if not match:
        return {}
    try:
        data = json.loads(match.group(0))
    except json.JSONDecodeError:
        return {}
    out: dict[str, str] = {}
    for item in data.get("items", []) if isinstance(data, dict) else []:
        if not isinstance(item, dict) or item.get("id") not in cards:
            continue
        ok = check(cards[item["id"]], item.get("text"))
        if ok:
            out[item["id"]] = ok
    return out


def gemini_call(api_key: str, model: str):
    """실제 Gemini 를 부르는 함수를 만듭니다(테스트에서는 가짜 함수로 바꿉니다)."""

    def call(prompt: str) -> str:
        from google import genai
        from google.genai import types

        # 2026-12-02 gemini-3.8-flash 는 504 DEADLINE_EXCEEDED 가 잦았음 → 기본을 gemini-3.5-flash-lite 로(2026-12-03), 제한 45초, 다시 시도 안 함
        client = genai.Client(
            api_key=api_key,
            http_options=types.HttpOptions(timeout=45_000, retry_options=types.HttpRetryOptions(attempts=1)),
        )
        response = client.models.generate_content(
            model=model,
            contents=prompt,
            config=types.GenerateContentConfig(
                temperature=0.4,
                response_mime_type="application/json",
                max_output_tokens=600,
                # Flash-Lite 는 생각 설정 없이(빠름). 다른 모델이면 생각은 짧게
                **({} if "lite" in model else {"thinking_config": types.ThinkingConfig(thinking_level=types.ThinkingLevel.LOW)}),
            ),
        )
        return response.text or ""

    return call


_cache: OrderedDict[str, dict] = OrderedDict()


def polish(age: str, items: list[dict], call=None) -> dict:
    """카드들을 다듬어 돌려줍니다. call 이 없으면(키 없음) 원래 문장 그대로."""
    if age not in AGE_GUIDE:
        raise ValueError("나이 구분이 이상해요.")
    cards: dict[str, str] = {}
    for item in items[:MAX_CARDS]:
        cid, text = str(item.get("id", ""))[:40], str(item.get("text", ""))[:MAX_TEXT]
        if cid and text:
            cards[cid] = text

    def result(polished: dict[str, str], mode: str, reason: str = "") -> dict:
        return {
            "mode": mode,
            "reason": reason,  # rule 일 때 왜 AI 를 못 썼는지(화면에 짧게 보여 줌)
            "items": [{"id": cid, "text": polished.get(cid, text), "polished": cid in polished} for cid, text in cards.items()],
        }

    if not call:
        return result({}, "rule", "키가 없어요")
    if not cards:
        return result({}, "rule", "다듬을 문장이 없어요")
    key = hashlib.sha256(json.dumps([age, cards], ensure_ascii=False, sort_keys=True).encode()).hexdigest()
    if key in _cache:
        return _cache[key]
    prompt = PROMPT.format(age=AGE_GUIDE[age], cards=json.dumps([{"id": k, "text": v} for k, v in cards.items()], ensure_ascii=False))
    try:
        polished = parse_reply(call(prompt), cards)
    except Exception as error:  # 시간 초과 · 키 오류 · 한도 초과 등 → 문장 사전으로 (키 값은 찍지 않음)
        log.warning("Gemini 다듬기 실패: %s: %s", type(error).__name__, str(error)[:200])
        return result({}, "rule", f"Gemini 오류 ({type(error).__name__})")
    if not polished:
        log.warning("Gemini 다듬기: 검사를 통과한 문장이 없어요(카드 %d장)", len(cards))
    value = result(polished, "ai" if polished else "rule", "" if polished else "다듬은 문장이 검사를 통과하지 못했어요")
    _cache[key] = value
    while len(_cache) > 200:
        _cache.popitem(last=False)
    return value
