from typing import Dict, Optional
from sqlalchemy import String, Text, Integer, ForeignKey, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base

class Book(Base):
    __tablename__ = "books"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    category_id: Mapped[int] = mapped_column(ForeignKey("categories.id"), index=True, nullable=False)
    
    title: Mapped[Dict[str, str]] = mapped_column(JSON, nullable=False)
    description: Mapped[Optional[Dict[str, str]]] = mapped_column(JSON, nullable=True)
    
    author: Mapped[Dict[str, str]] = mapped_column(JSON, nullable=False)
    
    cover_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    file_url: Mapped[str] = mapped_column(String(500), nullable=False) 
    page_count: Mapped[int] = mapped_column("page_count", Integer, default=0)
    language: Mapped[str] = mapped_column(String(10), default="uz")
    
    category = relationship("Category", backref="books")