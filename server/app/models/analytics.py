from datetime import date as date_type
from sqlalchemy import Date, Integer
from sqlalchemy.orm import Mapped, mapped_column
from app.core.database import Base


class DailyVisitor(Base):
    __tablename__ = "daily_visitors"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    date: Mapped[date_type] = mapped_column(Date, unique=True, index=True, nullable=False)
    unique_visitors: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
