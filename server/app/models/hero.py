import enum
from sqlalchemy import Column, Integer, String, Text, ForeignKey, DateTime, func
from sqlalchemy.orm import relationship
from app.core.database import Base


class HeroSlide(Base):
    __tablename__ = "hero_slides"

    id = Column(Integer, primary_key=True, index=True)
    category_key = Column(String(50), nullable=False)

    badge_uz = Column(String(100), nullable=False)
    badge_ru = Column(String(100), nullable=False)
    badge_en = Column(String(100), nullable=False)

    title_uz = Column(String(255), nullable=False)
    title_ru = Column(String(255), nullable=False)
    title_en = Column(String(255), nullable=False)

    description_uz = Column(Text, nullable=False)
    description_ru = Column(Text, nullable=False)
    description_en = Column(Text, nullable=False)

    bg_image_url = Column(String(500), nullable=False)
    order_index = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    books = relationship("HeroSlideBook", back_populates="slide", cascade="all, delete-orphan")


class HeroSlideBook(Base):
    __tablename__ = "hero_slide_books"

    id = Column(Integer, primary_key=True, index=True)
    slide_id = Column(Integer, ForeignKey("hero_slides.id", ondelete="CASCADE"), nullable=False)
    book_id = Column(Integer, ForeignKey("books.id", ondelete="CASCADE"), nullable=False)
    position = Column(Integer, default=1)

    slide = relationship("HeroSlide", back_populates="books")
    book = relationship("Book")