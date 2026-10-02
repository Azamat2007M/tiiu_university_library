from pydantic import BaseModel, ConfigDict
from typing import Dict, List, Optional, Union


class BookInSlideResponse(BaseModel):
    id: int
    title: Union[Dict[str, str], str]
    author: Union[Dict[str, str], str]
    cover_url: Optional[str] = None
    cover_image_url: Optional[str] = None

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class HeroSlideBookResponse(BaseModel):
    id: int
    slide_id: int
    book_id: int
    position: int
    book: BookInSlideResponse

    model_config = ConfigDict(from_attributes=True)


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
    book_ids: List[int] = []


# --- ДОБАВЛЕНО: Схема для обновления слайда ---
class HeroSlideUpdate(BaseModel):
    category_key: Optional[str] = None
    badge_uz: Optional[str] = None
    badge_ru: Optional[str] = None
    badge_en: Optional[str] = None
    title_uz: Optional[str] = None
    title_ru: Optional[str] = None
    title_en: Optional[str] = None
    description_uz: Optional[str] = None
    description_ru: Optional[str] = None
    description_en: Optional[str] = None
    bg_image_url: Optional[str] = None
    order_index: Optional[int] = None
    book_ids: Optional[List[int]] = None


class HeroSlideResponse(HeroSlideBase):
    id: int
    books: List[HeroSlideBookResponse] = []

    model_config = ConfigDict(from_attributes=True)