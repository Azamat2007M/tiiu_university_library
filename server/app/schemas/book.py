from typing import Dict, Optional
from pydantic import BaseModel, ConfigDict, Field
from app.schemas.category import CategoryResponse


class BookBase(BaseModel):
    category_id: int = Field(..., examples=[1])
    title: Dict[str, str] = Field(
        ...,
        examples=[
            {
                "uz": "Python asoslari",
                "ru": "Основы Python",
                "en": "Python Basics",
            }
        ],
    )
    description: Optional[Dict[str, str]] = Field(
        None,
        examples=[
            {
                "uz": "Boshlovchilar uchun darslik",
                "ru": "Учебник для начинающих",
                "en": "Textbook for beginners",
            }
        ],
    )
    author: Dict[str, str] = Field(
        ...,
        examples=[
            {
                "uz": "Guido van Rossum",
                "ru": "Гвидо ван Россум",
                "en": "Guido van Rossum",
            }
        ],
    )
    cover_url: Optional[str] = Field(None, examples=["https://example.com/cover.jpg"])
    file_url: str = Field(..., examples=["https://example.com/book.pdf"])
    page_count: int = Field(0, examples=[350])
    language: str = Field("uz", examples=["uz"])


class BookCreate(BookBase):
    pass


class BookUpdate(BaseModel):
    category_id: Optional[int] = None
    title: Optional[Dict[str, str]] = None
    description: Optional[Dict[str, str]] = None
    author: Optional[Dict[str, str]] = None
    cover_url: Optional[str] = None
    file_url: Optional[str] = None
    page_count: Optional[int] = None
    language: Optional[str] = None


class BookResponse(BookBase):
    id: int
    category: CategoryResponse

    model_config = ConfigDict(from_attributes=True)