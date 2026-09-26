from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.api.deps import get_db
from app.models.hero import HeroSlide, HeroSlideBook
from app.models.book import Book
from app.schemas.hero import HeroSlideCreate, HeroSlideResponse

router = APIRouter()


@router.get("/", response_model=List[HeroSlideResponse])
async def get_public_slides(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(HeroSlide)
        .options(
            selectinload(HeroSlide.books).selectinload(HeroSlideBook.book)
        )
        .order_by(HeroSlide.order_index.asc())
    )
    return result.scalars().all()


@router.post("/", response_model=HeroSlideResponse, status_code=status.HTTP_201_CREATED)
async def create_slide(slide_data: HeroSlideCreate, db: AsyncSession = Depends(get_db)):
    if slide_data.book_ids:
        books_db = await db.execute(select(Book).filter(Book.id.in_(slide_data.book_ids)))
        existing_books = books_db.scalars().all()
        if len(existing_books) != len(set(slide_data.book_ids)):
            raise HTTPException(
                status_code=404, 
                detail="Юборилган book_ids орасида базада топилмаган китоблар бор"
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
            selectinload(HeroSlide.books).selectinload(HeroSlideBook.book)
        )
        .filter(HeroSlide.id == new_slide.id)
    )
    return result.scalars().first()


@router.delete("/{slide_id}", status_code=status.HTTP_200_OK)
async def delete_slide(slide_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(HeroSlide).filter(HeroSlide.id == slide_id))
    slide = result.scalars().first()

    if not slide:
        raise HTTPException(status_code=404, detail="Слайд топилмади")

    await db.delete(slide)
    await db.commit()
    return {"message": "Слайд муваффақиятли ўчирилди"}