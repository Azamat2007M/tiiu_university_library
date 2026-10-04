from sqlalchemy.future import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.user import User, UserRole
from app.core.security import get_password_hash
from app.core.config import settings

async def init_admin(session: AsyncSession):
    admin_email = getattr(settings, "FIRST_SUPERUSER_EMAIL", "admin@university.edu")
    query = select(User).where(User.email == admin_email)
    result = await session.execute(query)
    admin = result.scalar_one_or_none()

    if not admin:
        new_admin = User(
            email=admin_email,
            hashed_password=get_password_hash(getattr(settings, "FIRST_SUPERUSER_PASSWORD", "admin12345")),
            full_name="System Administrator",
            role=UserRole.ADMIN,
            is_active=True
        )
        session.add(new_admin)
        await session.commit()