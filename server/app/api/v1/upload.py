import uuid
import boto3
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, status

from app.api.deps import get_current_admin
from app.models.user import User
from app.core.config import settings

router = APIRouter()

s3_client = boto3.client(
    "s3",
    endpoint_url=f"https://{settings.CLOUDFLARE_ACCOUNT_ID}.r2.cloudflarestorage.com",
    aws_access_key_id=settings.CLOUDFLARE_ACCESS_KEY_ID,
    aws_secret_access_key=settings.CLOUDFLARE_SECRET_ACCESS_KEY,
    region_name="auto",
)

ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"]


@router.post("/image", status_code=status.HTTP_201_CREATED)
async def upload_image(
    file: UploadFile = File(...),
    folder: str = "slides",
    current_admin: User = Depends(get_current_admin)
):
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Только JPEG, PNG, WEBP, GIF и SVG"
        )

    file_extension = file.filename.split(".")[-1].lower() if "." in file.filename else "jpg"
    unique_name = f"{uuid.uuid4().hex}.{file_extension}"
    file_key = f"{folder}/{unique_name}"

    try:
        content = await file.read()
        s3_client.put_object(
            Bucket=settings.CLOUDFLARE_R2_BUCKET_NAME,
            Key=file_key,
            Body=content,
            ContentType=file.content_type or "image/jpeg"
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Ошибка загрузки в R2: {str(e)}"
        )

    base_url = settings.CLOUDFLARE_R2_PUBLIC_DOMAIN.rstrip("/")
    file_url = f"{base_url}/{file_key}"

    return {"url": file_url}


@router.post("/file", status_code=status.HTTP_201_CREATED)
async def upload_file(
    file: UploadFile = File(...),
    folder: str = "books",
    current_admin: User = Depends(get_current_admin)
):
    file_extension = file.filename.split(".")[-1].lower() if "." in file.filename else "pdf"
    unique_name = f"{uuid.uuid4().hex}.{file_extension}"
    file_key = f"{folder}/{unique_name}"

    try:
        content = await file.read()
        s3_client.put_object(
            Bucket=settings.CLOUDFLARE_R2_BUCKET_NAME,
            Key=file_key,
            Body=content,
            ContentType=file.content_type or "application/octet-stream"
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Ошибка загрузки в R2: {str(e)}"
        )

    base_url = settings.CLOUDFLARE_R2_PUBLIC_DOMAIN.rstrip("/")
    file_url = f"{base_url}/{file_key}"

    return {"url": file_url}