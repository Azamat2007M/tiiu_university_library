from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.models.book import Book
from app.schemas.book import BookCreate, BookResponse

router = APIRouter()

@router.get("/", response_model=List[BookResponse])
async def get_books(
    category_id: Optional[int] = None,
    language: Optional[str] = None,
    skip: int = 0,
    limit: int = 20,
    db: AsyncSession = Depends(get_db)
):
    query = select(Book).options(selectinload(Book.category))
    
    if category_id:
        query = query.where(Book.category_id == category_id)
    if language:
        query = query.where(Book.language == language)
        
    query = query.offset(skip).limit(limit)
    result = await db.execute(query)
    books = result.scalars().all()
    return books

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
async def create_book(book_in: BookCreate, db: AsyncSession = Depends(get_db)):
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
    await db.refresh(new_book)
    
    query = select(Book).where(Book.id == new_book.id).options(selectinload(Book.category))
    result = await db.execute(query)
    return result.scalar_one()