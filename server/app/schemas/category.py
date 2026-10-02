from pydantic import BaseModel, Field
from typing import Dict, Optional

class CategoryBase(BaseModel):
    slug: str = Field(..., example="programming")
    name: Dict[str, str] = Field(
        ...,
        json_schema_extra={
            "example": {
                "uz": "Dasturlash",
                "ru": "Программирование",
                "en": "Programming"
            }
        }
    )

class CategoryCreate(CategoryBase):
    pass

class CategoryUpdate(BaseModel):
    slug: Optional[str] = Field(None, max_length=100)
    name: Optional[Dict[str, str]] = None

class CategoryResponse(CategoryBase):
    id: int

    class Config:
        from_attributes = True