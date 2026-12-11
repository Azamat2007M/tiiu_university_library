from fastapi import APIRouter
from app.api.v1.endpoints.categories import router as categories_router
from app.api.v1.endpoints.books import router as books_router
from app.api.v1.auth import router as auth_router
from app.api.v1.endpoints.hero_slides import router as hero_slides_router
from app.api.v1.upload import router as upload_router
from app.api.v1.endpoints import users
from app.api.v1.endpoints.analytics import router as analytics_router
from app.api.v1.endpoints.admin import router as admin_router

api_router = APIRouter()

api_router.include_router(auth_router, prefix="/auth", tags=["Auth"])
api_router.include_router(categories_router, prefix="/categories", tags=["Categories"])
api_router.include_router(books_router, prefix="/books", tags=["Books"])
api_router.include_router(hero_slides_router, prefix="/hero-slides", tags=["Hero Slides"])
api_router.include_router(upload_router, prefix="/upload", tags=["Upload"])
api_router.include_router(users.router, prefix="/users", tags=["users"])
api_router.include_router(analytics_router, prefix="/analytics", tags=["Analytics"])
api_router.include_router(admin_router, prefix="/admin", tags=["Admin"])