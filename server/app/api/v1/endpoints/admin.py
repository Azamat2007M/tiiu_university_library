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
    GeminiKeyMissingError,
    TranslationUnavailableError,
    translate_book_payload,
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
    try:
        result = await translate_book_payload(
            source_lang=payload.source_lang,
            title=payload.title,
            author=payload.author,
            description=payload.description,
        )
    except GeminiKeyMissingError:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="GEMINI_KEY_MISSING",
        )
    except TranslationUnavailableError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Gemini error: {exc}",
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Gemini error: {exc}",
        )

    return AdminTranslateResponse(
        title=LocalizedFieldResult(**result["title"]),
        author=LocalizedFieldResult(**result["author"]),
        description=LocalizedFieldResult(**result["description"]),
    )
