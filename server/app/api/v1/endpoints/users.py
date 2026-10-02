from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.api.deps import get_db, get_current_admin
from app.core.security import get_password_hash
from app.models.user import User, UserRole
from app.schemas.user import UserCreate, UserResponse, UserUpdate # <--- Импорт UserUpdate

router = APIRouter()

@router.get("/", response_model=List[UserResponse])
async def get_admins(
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """Получить список всех администраторов"""
    query = select(User).where(User.role == UserRole.ADMIN)
    result = await db.execute(query)
    return result.scalars().all()

@router.post("/", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_admin(
    user_in: UserCreate,
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """Создать нового администратора"""
    query = select(User).where(User.email == user_in.email)
    result = await db.execute(query)
    if result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Пользователь с таким email уже существует"
        )

    new_admin = User(
        email=user_in.email,
        hashed_password=get_password_hash(user_in.password),
        full_name=user_in.full_name,
        role=UserRole.ADMIN,
        is_active=True
    )
    db.add(new_admin)
    await db.commit()
    await db.refresh(new_admin)
    return new_admin

@router.put("/{user_id}", response_model=UserResponse)
async def update_admin(
    user_id: int,
    user_in: UserUpdate,
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """Обновить данные администратора"""
    query = select(User).where(User.id == user_id, User.role == UserRole.ADMIN)
    result = await db.execute(query)
    user = result.scalar_one_or_none()
    
    if not user:
        raise HTTPException(status_code=404, detail="Администратор не найден")

    # Проверка уникальности email, если он меняется
    if user_in.email and user_in.email != user.email:
        email_query = select(User).where(User.email == user_in.email)
        email_result = await db.execute(email_query)
        if email_result.scalar_one_or_none():
            raise HTTPException(status_code=400, detail="Этот email уже занят")
        user.email = user_in.email

    if user_in.full_name is not None:
        user.full_name = user_in.full_name
        
    if user_in.password:
        user.hashed_password = get_password_hash(user_in.password)

    await db.commit()
    await db.refresh(user)
    return user

@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_admin(
    user_id: int,
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """Удалить администратора"""
    # Защита от удаления самого себя
    if user_id == current_admin.id:
        raise HTTPException(status_code=400, detail="Нельзя удалить самого себя")

    query = select(User).where(User.id == user_id, User.role == UserRole.ADMIN)
    result = await db.execute(query)
    user = result.scalar_one_or_none()
    
    if not user:
        raise HTTPException(status_code=404, detail="Администратор не найден")

    await db.delete(user)
    await db.commit()
    return None