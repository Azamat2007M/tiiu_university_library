import json
import re
import urllib.parse
import urllib.request
from typing import Literal

import anyio

LangCode = Literal["uz", "ru", "en"]

APOSTROPHE_CHARS = "'’‘ʻʼ`"
_APOSTROPHE_CLASS = f"[{re.escape(APOSTROPHE_CHARS)}]"


def normalize_uzbek_alphabet(text: str) -> str:
    """Convert standard Uzbek Latin text to the updated alphabet (ö, ḡ, ş, ç, ’)."""
    if not text:
        return ""

    # Replace macron O/o if present
    result = text.replace("Ō", "Ö").replace("ō", "ö")

    # Convert O' / G' variants (including o‘, oʻ, oʼ, o', etc.)
    result = re.sub(rf"O{_APOSTROPHE_CLASS}", "Ö", result)
    result = re.sub(rf"o{_APOSTROPHE_CLASS}", "ö", result)
    result = re.sub(rf"G{_APOSTROPHE_CLASS}", "Ḡ", result)
    result = re.sub(rf"g{_APOSTROPHE_CLASS}", "ḡ", result)

    # Convert Sh / Ch digraphs
    result = result.replace("SH", "Ş").replace("Sh", "Ş").replace("sh", "ş")
    result = result.replace("CH", "Ç").replace("Ch", "Ç").replace("ch", "ç")

    # Normalize remaining apostrophes (tutuq belgisi) to ’
    result = re.sub(_APOSTROPHE_CLASS, "’", result)
    return result


def ensure_capitalized(text: str) -> str:
    """Capitalize the first alphabetical character of text without altering the rest."""
    if not text:
        return ""
    stripped = text.strip()
    if not stripped:
        return ""
    return stripped[0].upper() + stripped[1:]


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
        "А": "A", "а": "a",
        "Б": "B", "б": "b",
        "В": "V", "в": "v",
        "Г": "G", "г": "g",
        "Д": "D", "д": "d",
        "Ё": "Yo", "ё": "yo",
        "Ж": "J", "ж": "j",
        "З": "Z", "з": "z",
        "И": "I", "и": "i",
        "Й": "Y", "й": "y",
        "К": "K", "к": "k",
        "Л": "L", "л": "l",
        "М": "M", "м": "m",
        "Н": "N", "н": "n",
        "О": "O", "о": "o",
        "П": "P", "п": "p",
        "Р": "R", "р": "r",
        "С": "S", "с": "s",
        "Т": "T", "т": "t",
        "У": "U", "у": "u",
        "Ф": "F", "ф": "f",
        "Х": "X", "х": "x",
        "Ч": "Ç", "ч": "ç",
        "Ш": "Ş", "ш": "ş",
        "Щ": "Şç", "щ": "şç",
        "Ъ": "’", "ъ": "’",
        "Ы": "I", "ы": "i",
        "Ь": "", "ь": "",
        "Э": "E", "э": "e",
        "Ю": "Yu", "ю": "yu",
        "Я": "Ya", "я": "ya",
        "Ў": "Ö", "ў": "ö",
        "Қ": "Q", "қ": "q",
        "Ғ": "Ḡ", "ғ": "ḡ",
        "Ҳ": "H", "ҳ": "h",
    }
    out: list[str] = []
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
        "А": "A", "а": "a",
        "Б": "B", "б": "b",
        "В": "V", "в": "v",
        "Г": "G", "г": "g",
        "Д": "D", "д": "d",
        "Ё": "Yo", "ё": "yo",
        "Ж": "Zh", "ж": "zh",
        "З": "Z", "з": "z",
        "И": "I", "и": "i",
        "Й": "Y", "й": "y",
        "К": "K", "к": "k",
        "Л": "L", "л": "l",
        "М": "M", "м": "m",
        "Н": "N", "н": "n",
        "О": "O", "о": "o",
        "П": "P", "п": "p",
        "Р": "R", "р": "r",
        "С": "S", "с": "s",
        "Т": "T", "т": "t",
        "У": "U", "у": "u",
        "Ф": "F", "ф": "f",
        "Х": "Kh", "х": "kh",
        "Ц": "Ts", "ц": "ts",
        "Ч": "Ch", "ч": "ch",
        "Ш": "Sh", "ш": "sh",
        "Щ": "Shch", "щ": "shch",
        "Ъ": "", "ъ": "",
        "Ы": "Y", "ы": "y",
        "Ь": "", "ь": "",
        "Э": "E", "э": "e",
        "Ю": "Yu", "ю": "yu",
        "Я": "Ya", "я": "ya",
        "Ў": "O'", "ў": "o'",
        "Қ": "Q", "қ": "q",
        "Ғ": "G'", "ғ": "g'",
        "Ҳ": "H", "ҳ": "h",
    }
    out: list[str] = []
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


def _transliterate_uz_to_en(text: str) -> str:
    norm = normalize_uzbek_alphabet(text)
    replacements = [
        ("Ş", "Sh"), ("ş", "sh"),
        ("Ç", "Ch"), ("ç", "ch"),
        ("Ö", "O'"), ("ö", "o'"),
        ("Ḡ", "G'"), ("ḡ", "g'"),
        ("’", "'"),
    ]
    for src, dst in replacements:
        norm = norm.replace(src, dst)
    return norm


def _transliterate_uz_to_ru(text: str) -> str:
    norm = normalize_uzbek_alphabet(text)
    digraphs = [
        ("Yo", "Ё"), ("yo", "ё"),
        ("Yu", "Ю"), ("yu", "ю"),
        ("Ya", "Я"), ("ya", "я"),
        ("Ye", "Е"), ("ye", "е"),
        ("Ts", "Ц"), ("ts", "ц"),
    ]
    for src, dst in digraphs:
        norm = norm.replace(src, dst)

    mapping = {
        "A": "А", "a": "а",
        "B": "Б", "b": "б",
        "D": "Д", "d": "д",
        "E": "Э", "e": "э",
        "F": "Ф", "f": "ф",
        "G": "Г", "g": "г",
        "H": "Х", "h": "х",
        "I": "И", "i": "и",
        "J": "Ж", "j": "ж",
        "K": "К", "k": "к",
        "L": "Л", "l": "л",
        "M": "М", "m": "м",
        "N": "Н", "n": "н",
        "O": "О", "o": "о",
        "P": "П", "p": "п",
        "Q": "К", "q": "к",
        "R": "Р", "r": "р",
        "S": "С", "s": "с",
        "T": "Т", "t": "т",
        "U": "У", "u": "у",
        "V": "В", "v": "в",
        "X": "Х", "x": "х",
        "Y": "Й", "y": "й",
        "Z": "З", "z": "з",
        "Ö": "У", "ö": "у",
        "Ḡ": "Г", "ḡ": "г",
        "Ş": "Ш", "ş": "ш",
        "Ç": "Ч", "ç": "ч",
        "’": "",
    }
    return "".join(mapping.get(ch, ch) for ch in norm)


def _transliterate_en_to_uz(text: str) -> str:
    result = normalize_uzbek_alphabet(text)
    extra = [
        ("Kh", "X"), ("kh", "x"),
        ("Zh", "J"), ("zh", "j"),
        ("Gh", "Ḡ"), ("gh", "ḡ"),
    ]
    for src, dst in extra:
        result = result.replace(src, dst)
    return result


def _transliterate_en_to_ru(text: str) -> str:
    digraphs = [
        ("Shch", "Щ"), ("shch", "щ"),
        ("Sh", "Ш"), ("sh", "ш"),
        ("Ch", "Ч"), ("ch", "ч"),
        ("Kh", "Х"), ("kh", "х"),
        ("Zh", "Ж"), ("zh", "ж"),
        ("Ts", "Ц"), ("ts", "ц"),
        ("Yu", "Ю"), ("yu", "ю"),
        ("Ya", "Я"), ("ya", "я"),
        ("Yo", "Ё"), ("yo", "ё"),
        ("Ye", "Е"), ("ye", "е"),
        ("Ph", "Ф"), ("ph", "ф"),
        ("Th", "Т"), ("th", "т"),
    ]
    res = text
    for src, dst in digraphs:
        res = res.replace(src, dst)

    mapping = {
        "A": "А", "a": "а",
        "B": "Б", "b": "б",
        "C": "К", "c": "к",
        "D": "Д", "d": "д",
        "E": "Е", "e": "е",
        "F": "Ф", "f": "ф",
        "G": "Г", "g": "г",
        "H": "Х", "h": "х",
        "I": "И", "i": "и",
        "J": "Дж", "j": "дж",
        "K": "К", "k": "к",
        "L": "Л", "l": "л",
        "M": "М", "m": "м",
        "N": "Н", "n": "н",
        "O": "О", "o": "о",
        "P": "П", "p": "п",
        "Q": "К", "q": "к",
        "R": "Р", "r": "р",
        "S": "С", "s": "с",
        "T": "Т", "t": "т",
        "U": "У", "u": "у",
        "V": "В", "v": "в",
        "W": "В", "w": "в",
        "X": "Кс", "x": "кс",
        "Y": "Й", "y": "й",
        "Z": "З", "z": "з",
        "'": "", "’": "",
    }
    return "".join(mapping.get(ch, ch) for ch in res)


def transliterate_author(author: str, source_lang: LangCode, target_lang: LangCode) -> str:
    """Transliterate an author name between uz, ru, and en without machine-translating surnames."""
    cleaned = author.strip()
    if not cleaned:
        return ""
    if source_lang == target_lang:
        return _capitalize_author_words(
            normalize_uzbek_alphabet(cleaned) if target_lang == "uz" else cleaned
        )

    dispatch = {
        ("ru", "uz"): _transliterate_ru_to_uz,
        ("ru", "en"): _transliterate_ru_to_en,
        ("uz", "en"): _transliterate_uz_to_en,
        ("uz", "ru"): _transliterate_uz_to_ru,
        ("en", "uz"): _transliterate_en_to_uz,
        ("en", "ru"): _transliterate_en_to_ru,
    }
    fn = dispatch.get((source_lang, target_lang))
    converted = fn(cleaned) if fn else cleaned
    if target_lang == "uz":
        converted = normalize_uzbek_alphabet(converted)
    return _capitalize_author_words(converted)


def _fetch_google_translate(text: str, source_lang: LangCode, target_lang: LangCode) -> str:
    params = urllib.parse.urlencode({
        "client": "gtx",
        "sl": source_lang,
        "tl": target_lang,
        "dt": "t",
        "q": text,
    })
    url = f"https://translate.googleapis.com/translate_a/single?{params}"
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "Mozilla/5.0"},
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    if isinstance(data, list) and data and isinstance(data[0], list):
        return "".join(part[0] for part in data[0] if part and isinstance(part[0], str))
    raise ValueError("Unexpected Google Translate response")


def _fetch_mymemory_translate(text: str, source_lang: LangCode, target_lang: LangCode) -> str:
    params = urllib.parse.urlencode({
        "q": text,
        "langpair": f"{source_lang}|{target_lang}",
    })
    url = f"https://api.mymemory.translated.net/get?{params}"
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "Mozilla/5.0"},
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    translated = data.get("responseData", {}).get("translatedText")
    if isinstance(translated, str) and translated.strip():
        return translated
    raise ValueError("Unexpected MyMemory response")


def _translate_text_sync(text: str, source_lang: LangCode, target_lang: LangCode) -> str:
    cleaned = text.strip()
    if not cleaned:
        return ""
    if source_lang == target_lang:
        return normalize_uzbek_alphabet(cleaned) if target_lang == "uz" else cleaned

    # Normalize Uzbek source to standard Latin before sending to external translator
    query_text = cleaned
    if source_lang == "uz":
        query_text = _transliterate_uz_to_en(cleaned)

    try:
        translated = _fetch_google_translate(query_text, source_lang, target_lang)
    except Exception:
        translated = _fetch_mymemory_translate(query_text, source_lang, target_lang)

    if target_lang == "uz":
        translated = normalize_uzbek_alphabet(translated)

    return ensure_capitalized(translated)


async def translate_text(text: str, source_lang: LangCode, target_lang: LangCode) -> str:
    return await anyio.to_thread.run_sync(_translate_text_sync, text, source_lang, target_lang)
