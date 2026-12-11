from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import or_, cast, String, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.api.deps import get_db, get_current_admin
from app.models.user import User
from app.models.book import Book
from app.schemas.book import BookCreate, BookUpdate, BookResponse
from app.models.hero import HeroSlideBook
from app.api.v1.upload import delete_file_from_r2

router = APIRouter()


@router.get("/", response_model=List[BookResponse])
async def get_books(
    response: Response,
    category_id: Optional[int] = None,
    language: Optional[str] = None,
    popular: Optional[bool] = Query(None),
    search: Optional[str] = Query(None, description="Поисковый запрос (название или автор)"),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1),
    db: AsyncSession = Depends(get_db)
):
    filters = []

    if search and search.strip():
        search_pattern = f"%{search.strip()}%"
        filters.append(
            or_(
                cast(Book.title, String).ilike(search_pattern),
                cast(Book.author, String).ilike(search_pattern)
            )
        )

    if popular:
        if hasattr(Book, "is_bestseller"):
            filters.append(Book.is_bestseller == True)
        elif hasattr(Book, "is_popular"):
            filters.append(Book.is_popular == True)

    if category_id:
        filters.append(Book.category_id == category_id)
    if language:
        filters.append(Book.language == language)

    count_query = select(func.count(Book.id))
    if filters:
        count_query = count_query.where(*filters)
    total = await db.scalar(count_query) or 0
    response.headers["X-Total-Count"] = str(total)

    query = select(Book).options(selectinload(Book.category))
    if filters:
        query = query.where(*filters)
    query = query.order_by(Book.id.desc()).offset(skip).limit(limit)

    result = await db.execute(query)
    return result.scalars().all()


@router.get("/{book_id}", response_model=BookResponse)
async def get_book(book_id: int, db: AsyncSession = Depends(get_db)):
    query = select(Book).where(Book.id == book_id).options(selectinload(Book.category))
    result = await db.execute(query)
    book = result.scalar_one_or_none()
    
    if not book:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Книга не найдена"
        )
    return book


@router.post("/", response_model=BookResponse, status_code=status.HTTP_201_CREATED)
async def create_book(
    book_in: BookCreate, 
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    new_book = Book(
        category_id=book_in.category_id,
        title=book_in.title,
        description=book_in.description,
        author=book_in.author,
        cover_url=book_in.cover_url,
        file_url=book_in.file_url,
        page_count=book_in.page_count,
        language=book_in.language
    )
    db.add(new_book)
    await db.commit()
    
    query = select(Book).where(Book.id == new_book.id).options(selectinload(Book.category))
    result = await db.execute(query)
    return result.scalar_one()


@router.put("/{book_id}", response_model=BookResponse)
async def update_book(
    book_id: int,
    book_in: BookUpdate,
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    query = select(Book).where(Book.id == book_id).options(selectinload(Book.category))
    result = await db.execute(query)
    book = result.scalar_one_or_none()

    if not book:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Книга не найдена"
        )

    update_data = book_in.model_dump(exclude_unset=True)

    if "cover_url" in update_data and update_data["cover_url"] != book.cover_url:
        if book.cover_url:
            delete_file_from_r2(book.cover_url)

    if "file_url" in update_data and update_data["file_url"] != book.file_url:
        if book.file_url:
            delete_file_from_r2(book.file_url)

    for field, value in update_data.items():
        setattr(book, field, value)

    await db.commit()
    
    result = await db.execute(query)
    return result.scalar_one()


@router.delete("/{book_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_book(
    book_id: int,
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    book = await db.get(Book, book_id)
    if not book:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Книга не найдена"
        )

    hero_link_query = select(HeroSlideBook).where(HeroSlideBook.book_id == book_id).limit(1)
    hero_link_result = await db.execute(hero_link_query)
    if hero_link_result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Нельзя удалить книгу, так как она прикреплена к Hero-слайдеру"
        )

    cover_to_delete = book.cover_url
    file_to_delete = book.file_url

    await db.delete(book)
    await db.commit()

    if cover_to_delete:
        delete_file_from_r2(cover_to_delete)
    if file_to_delete:
        delete_file_from_r2(file_to_delete)

    return None