from pydantic import BaseModel, Field
from typing import Dict, Optional
from app.schemas.category import CategoryResponse

class BookBase(BaseModel):
    category_id: int = Field(..., example=1)
    title: Dict[str, str] = Field(
        ...,
        json_schema_extra={
            "example": {
                "uz": "Python asoslari",
                "ru": "Основы Python",
                "en": "Python Basics"
            }
        }
    )
    description: Optional[Dict[str, str]] = Field(
        None,
        json_schema_extra={
            "example": {
                "uz": "Boshlovchilar uchun darslik",
                "ru": "Учебник для начинающих",
                "en": "Textbook for beginners"
            }
        }
    )
    author: str = Field(..., example="Guido van Rossum")
    cover_url: Optional[str] = Field(None, example="https://example.com/cover.jpg")
    file_url: str = Field(..., example="https://example.com/book.pdf")
    page_count: int = Field(0, example=350)
    language: str = Field("uz", example="uz")

class BookCreate(BookBase):
    pass

class BookResponse(BookBase):
    id: int
    category: CategoryResponse

    class Config:
        from_attributes = True