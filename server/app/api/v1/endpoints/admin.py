import asyncio
from datetime import datetime, timedelta, timezone
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.api.deps import get_current_admin, get_db
from app.api.v1.endpoints.analytics import ACTIVE_SESSIONS, prune_active_sessions
from app.core.translate import (
    LangCode,
    normalize_uzbek_alphabet,
    translate_text,
    transliterate_author,
)
from app.models.analytics import DailyVisitor
from app.models.book import Book
from app.models.category import Category
from app.models.hero import HeroSlide
from app.models.user import User

router = APIRouter()


@router.get("/stats")
async def get_admin_stats(
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    total_books = await db.scalar(select(func.count(Book.id))) or 0
    total_categories = await db.scalar(select(func.count(Category.id))) or 0
    total_hero_slides = await db.scalar(select(func.count(HeroSlide.id))) or 0

    cat_rows = (
        await db.execute(
            select(Category.id, Category.name, func.count(Book.id))
            .outerjoin(Book, Book.category_id == Category.id)
            .group_by(Category.id)
            .order_by(func.count(Book.id).desc())
        )
    ).all()

    books_by_category = [
        {"category_id": cid, "name": cname, "count": count}
        for cid, cname, count in cat_rows
    ]

    lang_rows = (
        await db.execute(
            select(Book.language, func.count(Book.id))
            .group_by(Book.language)
            .order_by(func.count(Book.id).desc())
        )
    ).all()

    books_by_language = [
        {"language": (lang or "uz").upper(), "count": count}
        for lang, count in lang_rows
    ]

    now = datetime.now(timezone.utc)
    prune_active_sessions(now)
    online_now = max(1, len(ACTIVE_SESSIONS))

    today = now.date()
    days_count = 14
    start_date = today - timedelta(days=days_count - 1)
    visitor_rows = (
        await db.execute(
            select(DailyVisitor).where(DailyVisitor.date >= start_date)
        )
    ).scalars().all()
    visitors_by_date = {row.date: row.unique_visitors for row in visitor_rows}

    daily_visits = [
        {
            "date": (start_date + timedelta(days=i)).isoformat(),
            "visitors": visitors_by_date.get(start_date + timedelta(days=i), 0),
        }
        for i in range(days_count)
    ]

    return {
        "total_books": total_books,
        "total_categories": total_categories,
        "total_hero_slides": total_hero_slides,
        "books_by_category": books_by_category,
        "books_by_language": books_by_language,
        "online_now": online_now,
        "daily_visits": daily_visits,
    }


class AdminTranslateRequest(BaseModel):
    source_lang: Literal["uz", "ru", "en"]
    title: str = ""
    author: str = ""
    description: str = ""


class LocalizedFieldResult(BaseModel):
    uz: str
    ru: str
    en: str


class AdminTranslateResponse(BaseModel):
    title: LocalizedFieldResult
    author: LocalizedFieldResult
    description: LocalizedFieldResult


@router.post("/translate", response_model=AdminTranslateResponse)
async def translate_book_fields(
    payload: AdminTranslateRequest,
    current_admin: User = Depends(get_current_admin),
):
    src: LangCode = payload.source_lang
    targets: list[LangCode] = [lang for lang in ("uz", "ru", "en") if lang != src]

    title_result: dict[str, str] = {
        src: normalize_uzbek_alphabet(payload.title.strip()) if src == "uz" else payload.title.strip()
    }
    author_result: dict[str, str] = {
        src: normalize_uzbek_alphabet(payload.author.strip()) if src == "uz" else payload.author.strip()
    }
    desc_result: dict[str, str] = {
        src: normalize_uzbek_alphabet(payload.description.strip()) if src == "uz" else payload.description.strip()
    }

    try:
        async def _empty() -> str:
            return ""

        tasks = []
        for dst in targets:
            tasks.append(translate_text(payload.title, src, dst) if payload.title.strip() else _empty())
            tasks.append(translate_text(payload.description, src, dst) if payload.description.strip() else _empty())
            author_result[dst] = transliterate_author(payload.author, src, dst) if payload.author.strip() else ""

        results = await asyncio.gather(*tasks)
        for idx, dst in enumerate(targets):
            title_result[dst] = results[idx * 2]
            desc_result[dst] = results[idx * 2 + 1]
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Ошибка сервиса перевода: {str(exc)}",
        )

    return AdminTranslateResponse(
        title=LocalizedFieldResult(**title_result),
        author=LocalizedFieldResult(**author_result),
        description=LocalizedFieldResult(**desc_result),
    )
