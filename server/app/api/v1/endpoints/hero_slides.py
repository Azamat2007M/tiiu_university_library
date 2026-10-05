from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload, joinedload
from sqlalchemy import delete

from app.api.deps import get_db, get_current_admin
from app.models.user import User
from app.models.hero import HeroSlide, HeroSlideBook
from app.models.book import Book
from app.schemas.hero import HeroSlideCreate, HeroSlideUpdate, HeroSlideResponse
from app.api.v1.upload import delete_file_from_r2

router = APIRouter()

@router.get("/", response_model=List[HeroSlideResponse])
async def get_public_slides(db: AsyncSession = Depends(get_db)):
    try:
        stmt = (
            select(HeroSlide)
            .options(
                selectinload(HeroSlide.books).joinedload(HeroSlideBook.book)
            )
            .order_by(HeroSlide.order_index.asc())
        )
        
        result = await db.execute(stmt)
        return result.scalars().unique().all()
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e)
        )

@router.post("/", response_model=HeroSlideResponse, status_code=status.HTTP_201_CREATED)
async def create_slide(
    slide_data: HeroSlideCreate, 
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    if slide_data.book_ids:
        books_db = await db.execute(select(Book).filter(Book.id.in_(slide_data.book_ids)))
        existing_books = books_db.scalars().all()
        if len(existing_books) != len(set(slide_data.book_ids)):
            raise HTTPException(
                status_code=404, 
                detail="Среди переданных book_ids есть несуществующие книги"
            )

    new_slide = HeroSlide(
        category_key=slide_data.category_key,
        badge_uz=slide_data.badge_uz, badge_ru=slide_data.badge_ru, badge_en=slide_data.badge_en,
        title_uz=slide_data.title_uz, title_ru=slide_data.title_ru, title_en=slide_data.title_en,
        description_uz=slide_data.description_uz, description_ru=slide_data.description_ru, description_en=slide_data.description_en,
        bg_image_url=slide_data.bg_image_url,
        order_index=slide_data.order_index
    )
    db.add(new_slide)
    await db.commit()
    await db.refresh(new_slide)

    if slide_data.book_ids:
        for idx, b_id in enumerate(slide_data.book_ids[:3], start=1):
            slide_book = HeroSlideBook(
                slide_id=new_slide.id,
                book_id=b_id,
                position=idx
            )
            db.add(slide_book)

        await db.commit()

    result = await db.execute(
        select(HeroSlide)
        .options(
            selectinload(HeroSlide.books).joinedload(HeroSlideBook.book)
        )
        .filter(HeroSlide.id == new_slide.id)
    )
    return result.scalars().unique().first()


@router.put("/{slide_id}", response_model=HeroSlideResponse)
async def update_slide(
    slide_id: int, 
    slide_data: HeroSlideUpdate, 
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    stmt = (
        select(HeroSlide)
        .options(
            selectinload(HeroSlide.books).joinedload(HeroSlideBook.book)
        )
        .filter(HeroSlide.id == slide_id)
    )
    result = await db.execute(stmt)
    slide = result.scalars().unique().first()

    if not slide:
        raise HTTPException(status_code=404, detail="Слайд не найден")

    update_data = slide_data.model_dump(exclude_unset=True)
    book_ids = update_data.pop("book_ids", None)

    old_bg_url = slide.bg_image_url
    new_bg_url = update_data.get("bg_image_url")
    if new_bg_url and old_bg_url and new_bg_url != old_bg_url:
        delete_file_from_r2(old_bg_url)

    for field, value in update_data.items():
        setattr(slide, field, value)

    if book_ids is not None:
        if book_ids:
            books_db = await db.execute(select(Book).filter(Book.id.in_(book_ids)))
            existing_books = books_db.scalars().all()
            if len(existing_books) != len(set(book_ids)):
                raise HTTPException(
                    status_code=404, 
                    detail="Среди переданных book_ids есть несуществующие книги"
                )

        await db.execute(delete(HeroSlideBook).where(HeroSlideBook.slide_id == slide_id))

        if book_ids:
            for idx, b_id in enumerate(book_ids[:3], start=1):
                slide_book = HeroSlideBook(
                    slide_id=slide.id,
                    book_id=b_id,
                    position=idx
                )
                db.add(slide_book)

    await db.commit()

    updated_result = await db.execute(
        select(HeroSlide)
        .options(
            selectinload(HeroSlide.books).joinedload(HeroSlideBook.book)
        )
        .filter(HeroSlide.id == slide_id)
    )
    return updated_result.scalars().unique().first()


@router.delete("/{slide_id}", status_code=status.HTTP_200_OK)
async def delete_slide(
    slide_id: int, 
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    result = await db.execute(select(HeroSlide).filter(HeroSlide.id == slide_id))
    slide = result.scalars().first()

    if not slide:
        raise HTTPException(status_code=404, detail="Слайд не найден")

    if slide.bg_image_url:
        delete_file_from_r2(slide.bg_image_url)

    await db.delete(slide)
    await db.commit()
    return {"message": "Слайд успешно удалён"}