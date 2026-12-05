"""어른 메뉴용 Gemini 질문 도우미. 키는 서버에만 두고, 검색 근거 링크를 함께 반환합니다."""
import logging

log = logging.getLogger("uvicorn.error")


def ask(api_key: str, model: str, question: str, context: list[str]) -> dict:
    question = question.strip()[:500]
    context = [str(x).strip()[:180] for x in context[:8] if str(x).strip()]
    if not question:
        raise ValueError("질문을 입력해 주세요.")
    if not api_key:
        return {"mode": "rule", "answer": "Gemini 키가 설정되지 않아 답을 준비하지 못했어요.", "sources": []}
    try:
        from google import genai
        from google.genai import types

        prompt = "현재 제주 라이브랩 문맥:\n" + "\n".join(f"- {x}" for x in context) + f"\n\n질문: {question}"
        client = genai.Client(api_key=api_key, http_options=types.HttpOptions(timeout=20_000, retry_options=types.HttpRetryOptions(attempts=1)))
        response = client.models.generate_content(
            model=model,
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction="선생님·보호자에게 제주 라이브랩 수업을 돕는 답을 해. 현재 문맥의 관측값과 검색 결과를 구분하고, 초등학생에게 설명할 수 있게 3~4문단 이내로 간결하게 답해. 모르는 값은 지어내지 마.",
                tools=[types.Tool(google_search=types.GoogleSearch())],
                temperature=0.2,
                max_output_tokens=500,
            ),
        )
        sources = []
        metadata = getattr(response.candidates[0], "grounding_metadata", None) if response.candidates else None
        for chunk in getattr(metadata, "grounding_chunks", []) or []:
            web = getattr(chunk, "web", None)
            uri, title = getattr(web, "uri", None), getattr(web, "title", None)
            if uri and uri.startswith("http"):
                sources.append({"title": title or uri, "url": uri})
        return {"mode": "ai", "answer": (response.text or "답을 받지 못했어요.").strip(), "sources": sources[:6]}
    except Exception as error:
        log.warning("Gemini 질문 도우미 실패: %s: %s", type(error).__name__, str(error)[:200])
        return {"mode": "rule", "answer": "지금은 AI 답을 불러오지 못했어요. 화면의 실제 관측값과 출처를 먼저 확인해 주세요.", "sources": []}
