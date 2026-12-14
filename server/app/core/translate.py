from collections import OrderedDict
import json
import os
import re
import time
from typing import Dict, List, Literal, Tuple
import urllib.parse
import urllib.request

import anyio

LangCode = Literal["uz", "ru", "en"]

APOSTROPHE_CHARS = "'’‘ʻʼ`"
_APOSTROPHE_CLASS = f"[{re.escape(APOSTROPHE_CHARS)}]"
_BATCH_SEP = "\n[[[SEP]]]\n"
_BATCH_SPLIT_RE = re.compile(r"\s*\[\[\[\s*SEP\s*\]\]\]\s*", re.IGNORECASE)
_CHROME_UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/131.0.0.0 Safari/537.36"
)
_CACHE_MAX_SIZE = 500
_TRANSLATE_CACHE: "OrderedDict[Tuple[str, str, str, str], Dict[str, Dict[str, str]]]" = OrderedDict()


class TranslationUnavailableError(Exception):
    """Raised when all translation providers fail or rate-limit."""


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
    """Convert updated Uzbek alphabet (ö, ḡ, ş, ç, ’) to classic Uzbek Latin for translators."""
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


def _capitalize_author_words(text: str) -> str:
    """Capitalize each word/initial in an author name."""
    def cap_match(match: re.Match[str]) -> str:
        word = match.group(0)
        return word[0].upper() + word[1:]

    return re.sub(r"[^\s,;.&/()\-]+", cap_match, text.strip())


def _is_cyrillic(ch: str) -> bool:
    return "\u0400" <= ch <= "\u04ff"


def _transliterate_ru_to_uz(text: str) -> str:
    vowels = set("АЕЁИОУЫЭЮЯаеёиоуыэюяЎў")
    soft_or_hard = set("ЬЪьъ")
    mapping = {
        "А": "A", "а": "a", "Б": "B", "б": "b", "В": "V", "в": "v",
        "Г": "G", "г": "g", "Д": "D", "д": "d", "Ё": "Yo", "ё": "yo",
        "Ж": "J", "ж": "j", "З": "Z", "з": "z", "И": "I", "и": "i",
        "Й": "Y", "й": "y", "К": "K", "к": "k", "Л": "L", "л": "l",
        "М": "M", "м": "m", "Н": "N", "н": "n", "О": "O", "о": "o",
        "П": "P", "п": "p", "Р": "R", "р": "r", "С": "S", "с": "s",
        "Т": "T", "т": "t", "У": "U", "у": "u", "Ф": "F", "ф": "f",
        "Х": "X", "х": "x", "Ч": "Ç", "ч": "ç", "Ш": "Ş", "ш": "ş",
        "Щ": "Şç", "щ": "şç", "Ъ": "’", "ъ": "’", "Ы": "I", "ы": "i",
        "Ь": "", "ь": "", "Э": "E", "э": "e", "Ю": "Yu", "ю": "yu",
        "Я": "Ya", "я": "ya", "Ў": "Ö", "ў": "ö", "Қ": "Q", "қ": "q",
        "Ғ": "Ḡ", "ғ": "ḡ", "Ҳ": "H", "ҳ": "h",
    }
    out: List[str] = []
    for i, ch in enumerate(text):
        prev = text[i - 1] if i > 0 else ""
        at_word_start = i == 0 or not _is_cyrillic(prev)
        if ch in ("Е", "е"):
            if at_word_start or prev in vowels or prev in soft_or_hard:
                out.append("Ye" if ch == "Е" else "ye")
            else:
                out.append("E" if ch == "Е" else "e")
        elif ch in ("Ц", "ц"):
            if at_word_start or prev in vowels or prev in soft_or_hard:
                out.append("S" if ch == "Ц" else "s")
            else:
                out.append("Ts" if ch == "Ц" else "ts")
        else:
            out.append(mapping.get(ch, ch))
    return "".join(out)


def _transliterate_ru_to_en(text: str) -> str:
    vowels = set("АЕЁИОУЫЭЮЯаеёиоуыэюяЎў")
    soft_or_hard = set("ЬЪьъ")
    mapping = {
        "А": "A", "а": "a", "Б": "B", "б": "b", "В": "V", "в": "v",
        "Г": "G", "г": "g", "Д": "D", "д": "d", "Ё": "Yo", "ё": "yo",
        "Ж": "Zh", "ж": "zh", "З": "Z", "з": "z", "И": "I", "и": "i",
        "Й": "Y", "й": "y", "К": "K", "к": "k", "Л": "L", "л": "l",
        "М": "M", "м": "m", "Н": "N", "н": "n", "О": "O", "о": "o",
        "П": "P", "п": "p", "Р": "R", "р": "r", "С": "S", "с": "s",
        "Т": "T", "т": "t", "У": "U", "у": "u", "Ф": "F", "ф": "f",
        "Х": "Kh", "х": "kh", "Ц": "Ts", "ц": "ts", "Ч": "Ch", "ч": "ch",
        "Ш": "Sh", "ш": "sh", "Щ": "Shch", "щ": "shch", "Ъ": "", "ъ": "",
        "Ы": "Y", "ы": "y", "Ь": "", "ь": "", "Э": "E", "э": "e",
        "Ю": "Yu", "ю": "yu", "Я": "Ya", "я": "ya", "Ў": "O'", "ў": "o'",
        "Қ": "Q", "қ": "q", "Ғ": "G'", "ғ": "g'", "Ҳ": "H", "ҳ": "h",
    }
    out: List[str] = []
    for i, ch in enumerate(text):
        prev = text[i - 1] if i > 0 else ""
        at_word_start = i == 0 or not _is_cyrillic(prev)
        if ch in ("Е", "е"):
            if at_word_start or prev in vowels or prev in soft_or_hard:
                out.append("Ye" if ch == "Е" else "ye")
            else:
                out.append("E" if ch == "Е" else "e")
        else:
            out.append(mapping.get(ch, ch))
    return "".join(out)


def _transliterate_uz_to_ru(text: str) -> str:
    norm = normalize_uzbek_alphabet(text)
    digraphs = [
        ("Yo", "Ё"), ("yo", "ё"), ("Yu", "Ю"), ("yu", "ю"),
        ("Ya", "Я"), ("ya", "я"), ("Ye", "Е"), ("ye", "е"),
        ("Ts", "Ц"), ("ts", "ц"),
    ]
    for src, dst in digraphs:
        norm = norm.replace(src, dst)

    mapping = {
        "A": "А", "a": "а", "B": "Б", "b": "б", "D": "Д", "d": "д",
        "E": "Э", "e": "э", "F": "Ф", "f": "ф", "G": "Г", "g": "г",
        "H": "Х", "h": "х", "I": "И", "i": "и", "J": "Ж", "j": "ж",
        "K": "К", "k": "к", "L": "Л", "l": "л", "M": "М", "m": "м",
        "N": "Н", "n": "н", "O": "О", "o": "о", "P": "П", "p": "п",
        "Q": "К", "q": "к", "R": "Р", "r": "р", "S": "С", "s": "с",
        "T": "Т", "t": "т", "U": "У", "u": "у", "V": "В", "v": "в",
        "X": "Х", "x": "х", "Y": "Й", "y": "й", "Z": "З", "z": "з",
        "Ö": "У", "ö": "у", "Ḡ": "Г", "ḡ": "г", "Ş": "Ш", "ş": "ш",
        "Ç": "Ч", "ç": "ч", "’": "",
    }
    return "".join(mapping.get(ch, ch) for ch in norm)


def _transliterate_en_to_ru(text: str) -> str:
    digraphs = [
        ("Shch", "Щ"), ("shch", "щ"), ("Sh", "Ш"), ("sh", "ш"),
        ("Ch", "Ч"), ("ch", "ч"), ("Kh", "Х"), ("kh", "х"),
        ("Zh", "Ж"), ("zh", "ж"), ("Ts", "Ц"), ("ts", "ц"),
        ("Yu", "Ю"), ("yu", "ю"), ("Ya", "Я"), ("ya", "я"),
        ("Yo", "Ё"), ("yo", "ё"), ("Ye", "Е"), ("ye", "е"),
        ("Ph", "Ф"), ("ph", "ф"), ("Th", "Т"), ("th", "т"),
    ]
    res = text
    for src, dst in digraphs:
        res = res.replace(src, dst)

    mapping = {
        "A": "А", "a": "а", "B": "Б", "b": "б", "C": "К", "c": "к",
        "D": "Д", "d": "д", "E": "Е", "e": "е", "F": "Ф", "f": "ф",
        "G": "Г", "g": "г", "H": "Х", "h": "х", "I": "И", "i": "и",
        "J": "Дж", "j": "дж", "K": "К", "k": "к", "L": "Л", "l": "л",
        "M": "М", "m": "м", "N": "Н", "n": "н", "O": "О", "o": "о",
        "P": "П", "p": "п", "Q": "К", "q": "к", "R": "Р", "r": "р",
        "S": "С", "s": "с", "T": "Т", "t": "т", "U": "У", "u": "у",
        "V": "В", "v": "в", "W": "В", "w": "в", "X": "Кс", "x": "кс",
        "Y": "Й", "y": "й", "Z": "З", "z": "з", "'": "", "’": "",
    }
    return "".join(mapping.get(ch, ch) for ch in res)


def transliterate_author(author: str, source_lang: LangCode, target_lang: LangCode) -> str:
    """Protect/transliterate author names without translating surnames as common nouns."""
    cleaned = author.strip()
    if not cleaned:
        return ""
    if source_lang == target_lang:
        res = normalize_uzbek_alphabet(cleaned) if target_lang == "uz" else cleaned
        return _capitalize_author_words(res)

    # Preserve Latin form between uz <-> en, only adapting alphabet markers
    if source_lang == "uz" and target_lang == "en":
        return _capitalize_author_words(to_classic_uzbek_latin(cleaned))
    if source_lang == "en" and target_lang == "uz":
        return _capitalize_author_words(normalize_uzbek_alphabet(cleaned))

    dispatch = {
        ("ru", "uz"): _transliterate_ru_to_uz,
        ("ru", "en"): _transliterate_ru_to_en,
        ("uz", "ru"): _transliterate_uz_to_ru,
        ("en", "ru"): _transliterate_en_to_ru,
    }
    fn = dispatch.get((source_lang, target_lang))
    converted = fn(cleaned) if fn else cleaned
    if target_lang == "uz":
        converted = normalize_uzbek_alphabet(converted)
    return _capitalize_author_words(converted)


def _fetch_gemini_batch(
    fields: Dict[str, str], source_lang: LangCode, target_lang: LangCode, api_key: str
) -> Dict[str, str]:
    lang_names = {"uz": "Uzbek", "ru": "Russian", "en": "English"}
    prompt = (
        f"Translate the following JSON fields from {lang_names[source_lang]} to {lang_names[target_lang]}. "
        "Return ONLY valid JSON with the exact same keys.\n"
        f"{json.dumps(fields, ensure_ascii=False)}"
    )
    url = (
        "https://generativelanguage.googleapis.com/v1beta/models/"
        f"gemini-2.0-flash:generateContent?key={urllib.parse.quote(api_key)}"
    )
    body = json.dumps({
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"responseMimeType": "application/json"},
    }).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=body,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=8) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    text = data["candidates"][0]["content"]["parts"][0]["text"]
    parsed = json.loads(text)
    return {k: str(parsed.get(k, "")) for k in fields}


def _fetch_google_batch(
    fields: Dict[str, str], source_lang: LangCode, target_lang: LangCode
) -> Dict[str, str]:
    keys = list(fields.keys())
    batched_text = _BATCH_SEP.join(fields[k] for k in keys)
    params = urllib.parse.urlencode({
        "client": "gtx",
        "sl": source_lang,
        "tl": target_lang,
        "dt": "t",
        "q": batched_text,
    })
    url = f"https://translate.googleapis.com/translate_a/single?{params}"
    req = urllib.request.Request(url, headers={"User-Agent": _CHROME_UA})
    with urllib.request.urlopen(req, timeout=8) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    if not isinstance(data, list) or not data or not isinstance(data[0], list):
        raise ValueError("Unexpected Google Translate response")

    translated_all = "".join(part[0] for part in data[0] if part and isinstance(part[0], str))
    if len(keys) == 1:
        return {keys[0]: translated_all}

    parts = _BATCH_SPLIT_RE.split(translated_all)
    if len(parts) != len(keys):
        raise ValueError("Batch separator mismatch")

    return {k: parts[idx] for idx, k in enumerate(keys)}


def _fetch_mymemory_batch(
    fields: Dict[str, str], source_lang: LangCode, target_lang: LangCode
) -> Dict[str, str]:
    result: Dict[str, str] = {}
    keys = list(fields.keys())
    for idx, key in enumerate(keys):
        if idx > 0:
            time.sleep(0.15)
        params = urllib.parse.urlencode({
            "q": fields[key],
            "langpair": f"{source_lang}|{target_lang}",
        })
        url = f"https://api.mymemory.translated.net/get?{params}"
        req = urllib.request.Request(url, headers={"User-Agent": _CHROME_UA})
        with urllib.request.urlopen(req, timeout=8) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        status_code = data.get("responseStatus", 200)
        translated = data.get("responseData", {}).get("translatedText")
        if status_code == 429 or not isinstance(translated, str) or not translated.strip():
            raise ValueError(f"MyMemory failed with status {status_code}")
        result[key] = translated
    return result


def _translate_batch_for_target(
    fields: Dict[str, str], source_lang: LangCode, target_lang: LangCode
) -> Dict[str, str]:
    if not fields:
        return {}

    gemini_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if gemini_key:
        try:
            return _fetch_gemini_batch(fields, source_lang, target_lang, gemini_key)
        except Exception:
            pass

    try:
        return _fetch_google_batch(fields, source_lang, target_lang)
    except Exception:
        pass

    try:
        return _fetch_mymemory_batch(fields, source_lang, target_lang)
    except Exception as exc:
        raise TranslationUnavailableError("All translation providers failed") from exc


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

    src_title_out = ensure_capitalized(
        normalize_uzbek_alphabet(clean_title) if source_lang == "uz" else clean_title
    )
    src_author_out = transliterate_author(clean_author, source_lang, source_lang)
    src_desc_out = ensure_capitalized(
        normalize_uzbek_alphabet(clean_desc) if source_lang == "uz" else clean_desc
    )

    title_res: Dict[str, str] = {source_lang: src_title_out}
    author_res: Dict[str, str] = {source_lang: src_author_out}
    desc_res: Dict[str, str] = {source_lang: src_desc_out}

    # Prepare normalized text for external translators when source is Uzbek
    query_fields: Dict[str, str] = {}
    if clean_title:
        query_fields["title"] = (
            to_classic_uzbek_latin(clean_title) if source_lang == "uz" else clean_title
        )
    if clean_desc:
        query_fields["description"] = (
            to_classic_uzbek_latin(clean_desc) if source_lang == "uz" else clean_desc
        )

    targets: List[LangCode] = [lang for lang in ("uz", "ru", "en") if lang != source_lang]

    for dst in targets:
        translated = _translate_batch_for_target(query_fields, source_lang, dst) if query_fields else {}

        raw_title = translated.get("title", "")
        raw_desc = translated.get("description", "")

        if dst == "uz":
            raw_title = normalize_uzbek_alphabet(raw_title)
            raw_desc = normalize_uzbek_alphabet(raw_desc)

        title_res[dst] = ensure_capitalized(raw_title) if clean_title else ""
        desc_res[dst] = ensure_capitalized(raw_desc) if clean_desc else ""
        author_res[dst] = transliterate_author(clean_author, source_lang, dst) if clean_author else ""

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
