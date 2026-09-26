from pydantic import BaseModel, Field
from typing import Dict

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

class CategoryResponse(CategoryBase):
    id: int

    class Config:
        from_attributes = True