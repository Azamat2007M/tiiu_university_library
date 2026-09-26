from pydantic import BaseModel, Field
from typing import Dict, List, Optional


class BookInSlideResponse(BaseModel):
    id: int
    title: Dict[str, str]
    author: str
    cover_image_url: Optional[str] = Field(default=None, alias="cover_url")

    class Config:
        from_attributes = True


class HeroSlideBookResponse(BaseModel):
    id: int
    slide_id: int
    book_id: int
    position: int
    book: BookInSlideResponse

    class Config:
        from_attributes = True


class HeroSlideBase(BaseModel):
    category_key: str
    badge_uz: str
    badge_ru: str
    badge_en: str
    title_uz: str
    title_ru: str
    title_en: str
    description_uz: str
    description_ru: str
    description_en: str
    bg_image_url: str
    order_index: int = 0


class HeroSlideCreate(HeroSlideBase):
    book_ids: List[int]


class HeroSlideResponse(HeroSlideBase):
    id: int
    books: List[HeroSlideBookResponse] = []

    class Config:
        from_attributes = True