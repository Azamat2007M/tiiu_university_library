from collections import OrderedDict
import json
import os
import re
from typing import Dict, List, Literal, Tuple
import urllib.error
import urllib.parse
import urllib.request

import anyio

from app.core.config import settings

LangCode = Literal["uz", "ru", "en"]

APOSTROPHE_CHARS = "'’‘ʻʼ`"
_APOSTROPHE_CLASS = f"[{re.escape(APOSTROPHE_CHARS)}]"
_GEMINI_MODELS = (
    "gemini-3.5-flash-lite",
    "gemini-3.8-flash",
    "gemini-2.5-flash-lite",
    "gemini-2.5-flash",
)
_CACHE_MAX_SIZE = 500
_TRANSLATE_CACHE: "OrderedDict[Tuple[str, str, str, str], Dict[str, Dict[str, str]]]" = OrderedDict()


class GeminiKeyMissingError(Exception):
    """Raised when GEMINI_API_KEY is not configured."""


class TranslationUnavailableError(Exception):
    """Raised when Gemini translation API fails across all fallback models."""


def normalize_uzbek_alphabet(text: str) -> str:
    """Convert standard Uzbek Latin text to the updated alphabet (ö, ḡ, ş, ç, ’)."""
    if not text:
        return ""

    result = text.replace("Ō", "Ö").replace("ō", "ö")

    result = re.sub(rf"O{_APOSTROPHE_CLASS}", "Ö", result)
    result = re.sub(rf"o{_APOSTROPHE_CLASS}", "ö", result)
    result = re.sub(rf"G{_APOSTROPHE_CLASS}", "Ḡ", result)
    result = re.sub(rf"g{_APOSTROPHE_CLASS}", "ḡ", result)

    result = result.replace("SH", "Ş").replace("Sh", "Ş").replace("sh", "ş")
    result = result.replace("CH", "Ç").replace("Ch", "Ç").replace("ch", "ç")

    result = re.sub(_APOSTROPHE_CLASS, "’", result)
    return result


def to_classic_uzbek_latin(text: str) -> str:
    """Convert updated Uzbek alphabet (ö, ḡ, ş, ç, ’) to classic Uzbek Latin for LLM input."""
    if not text:
        return ""
    replacements = [
        ("Ō", "O'"), ("ō", "o'"),
        ("Ö", "O'"), ("ö", "o'"),
        ("Ḡ", "G'"), ("ḡ", "g'"),
        ("Ş", "Sh"), ("ş", "sh"),
        ("Ç", "Ch"), ("ç", "ch"),
        ("’", "'"),
    ]
    res = text
    for src, dst in replacements:
        res = res.replace(src, dst)
    return res


def ensure_capitalized(text: str) -> str:
    """Ensure the first alphabetical character of text is uppercase."""
    if not text:
        return ""
    stripped = text.strip()
    if not stripped:
        return ""
    for idx, ch in enumerate(stripped):
        if ch.isalpha():
            return stripped[:idx] + ch.upper() + stripped[idx + 1:]
    return stripped


def _get_gemini_api_key() -> str:
    return (os.getenv("GEMINI_API_KEY", "") or settings.GEMINI_API_KEY or "").strip()


def _call_gemini_model(
    model: str,
    api_key: str,
    source_lang: LangCode,
    targets: List[LangCode],
    fields: Dict[str, str],
) -> Dict[str, Dict[str, str]]:
    target_1, target_2 = targets[0], targets[1]
    system_prompt = (
        f"You are a library catalog translator. Translate the provided book fields from {source_lang} "
        f"into {target_1} and {target_2}. Keep author names/initials accurately transliterated "
        f"(do not translate surnames literally). Use proper title/sentence capitalization. "
        f"For Uzbek ('uz'), use modern Uzbek Latin script. Return strictly valid JSON with keys "
        f"'{target_1}' and '{target_2}', each containing 'title', 'author', 'description'."
    )

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    payload = {
        "systemInstruction": {
            "parts": [{"text": system_prompt}],
        },
        "contents": [
            {
                "role": "user",
                "parts": [{"text": json.dumps(fields, ensure_ascii=False)}],
            }
        ],
        "generationConfig": {
            "responseMimeType": "application/json",
            "temperature": 0.2,
        },
    }

    req = urllib.request.Request(
        url,
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    text = data["candidates"][0]["content"]["parts"][0]["text"]
    parsed = json.loads(text)
    if not isinstance(parsed, dict):
        raise ValueError("Gemini response is not a JSON object")
    return parsed


def _translate_book_fields_sync(
    source_lang: LangCode, title: str, author: str, description: str
) -> Dict[str, Dict[str, str]]:
    clean_title = title.strip()
    clean_author = author.strip()
    clean_desc = description.strip()

    cache_key = (source_lang, clean_title, clean_author, clean_desc)
    cached = _TRANSLATE_CACHE.get(cache_key)
    if cached is not None:
        _TRANSLATE_CACHE.move_to_end(cache_key)
        return cached

    api_key = _get_gemini_api_key()
    if not api_key:
        raise GeminiKeyMissingError("GEMINI_API_KEY is missing")

    src_title_out = ensure_capitalized(
        normalize_uzbek_alphabet(clean_title) if source_lang == "uz" else clean_title
    )
    src_author_out = ensure_capitalized(
        normalize_uzbek_alphabet(clean_author) if source_lang == "uz" else clean_author
    )
    src_desc_out = ensure_capitalized(
        normalize_uzbek_alphabet(clean_desc) if source_lang == "uz" else clean_desc
    )

    title_res: Dict[str, str] = {source_lang: src_title_out}
    author_res: Dict[str, str] = {source_lang: src_author_out}
    desc_res: Dict[str, str] = {source_lang: src_desc_out}

    targets: List[LangCode] = [lang for lang in ("uz", "ru", "en") if lang != source_lang]

    # Send only non-empty fields to minimize token usage
    input_fields: Dict[str, str] = {}
    if clean_title:
        input_fields["title"] = (
            to_classic_uzbek_latin(clean_title) if source_lang == "uz" else clean_title
        )
    if clean_author:
        input_fields["author"] = (
            to_classic_uzbek_latin(clean_author) if source_lang == "uz" else clean_author
        )
    if clean_desc:
        input_fields["description"] = (
            to_classic_uzbek_latin(clean_desc) if source_lang == "uz" else clean_desc
        )

    if not input_fields:
        for dst in targets:
            title_res[dst] = ""
            author_res[dst] = ""
            desc_res[dst] = ""
        return {"title": title_res, "author": author_res, "description": desc_res}

    parsed_result: Dict[str, Dict[str, str]] | None = None
    last_error_text = "Unknown error"

    for model in _GEMINI_MODELS:
        try:
            parsed_result = _call_gemini_model(model, api_key, source_lang, targets, input_fields)
            break
        except urllib.error.HTTPError as exc:
            err_body = exc.read().decode("utf-8", errors="replace") if exc.fp else str(exc)
            print(f"[GEMINI ERROR] {model} -> {exc.code}: {err_body}")
            last_error_text = f"{exc.code}: {err_body}"
            continue
        except Exception as exc:
            print(f"[GEMINI ERROR] {model} -> {exc}")
            last_error_text = str(exc)
            continue

    if parsed_result is None:
        raise TranslationUnavailableError(last_error_text)

    for dst in targets:
        lang_obj = parsed_result.get(dst) if isinstance(parsed_result.get(dst), dict) else {}

        raw_title = str(lang_obj.get("title", "") or "") if clean_title else ""
        raw_author = str(lang_obj.get("author", "") or "") if clean_author else ""
        raw_desc = str(lang_obj.get("description", "") or "") if clean_desc else ""

        if dst == "uz":
            raw_title = normalize_uzbek_alphabet(raw_title)
            raw_author = normalize_uzbek_alphabet(raw_author)
            raw_desc = normalize_uzbek_alphabet(raw_desc)

        title_res[dst] = ensure_capitalized(raw_title) if clean_title else ""
        author_res[dst] = ensure_capitalized(raw_author) if clean_author else ""
        desc_res[dst] = ensure_capitalized(raw_desc) if clean_desc else ""

    output = {
        "title": title_res,
        "author": author_res,
        "description": desc_res,
    }

    _TRANSLATE_CACHE[cache_key] = output
    if len(_TRANSLATE_CACHE) > _CACHE_MAX_SIZE:
        _TRANSLATE_CACHE.popitem(last=False)

    return output


async def translate_book_payload(
    source_lang: LangCode, title: str, author: str, description: str
) -> Dict[str, Dict[str, str]]:
    return await anyio.to_thread.run_sync(
        _translate_book_fields_sync, source_lang, title, author, description
    )
