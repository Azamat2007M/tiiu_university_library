import os
import tempfile
import uuid
from urllib.parse import urlparse
import anyio
import boto3
from botocore.config import Config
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
    config=Config(connect_timeout=15, read_timeout=120, retries={"max_attempts": 3}),
)

MAX_BOOK_SIZE = 30 * 1024 * 1024
MAX_IMAGE_SIZE = 3 * 1024 * 1024
CHUNK_SIZE = 1024 * 1024

ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"]
ALLOWED_COVER_TYPES = {"image/jpeg", "image/png", "image/webp"}
ALLOWED_COVER_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_BOOK_EXTENSIONS = {".pdf", ".epub"}
ALLOWED_BOOK_TYPES = {"application/pdf", "application/epub+zip", "application/octet-stream", ""}


async def read_upload_with_limit(file: UploadFile, max_bytes: int, error_detail: str) -> bytes:
    if file.size is not None and file.size > max_bytes:
        raise HTTPException(
            status_code=413,
            detail=error_detail,
        )

    chunks = []
    total_bytes = 0
    while chunk := await file.read(CHUNK_SIZE):
        total_bytes += len(chunk)
        if total_bytes > max_bytes:
            raise HTTPException(
                status_code=413,
                detail=error_detail,
            )
        chunks.append(chunk)
    return b"".join(chunks)


def delete_file_from_r2(file_url: str) -> bool:
    if not file_url:
        return False
    try:
        parsed_url = urlparse(file_url)
        file_key = parsed_url.path.lstrip("/")

        if file_key:
            s3_client.delete_object(
                Bucket=settings.CLOUDFLARE_R2_BUCKET_NAME,
                Key=file_key,
            )
            return True
    except Exception as e:
        print(f"[R2 DELETE ERROR] Не удалось удалить файл {file_url}: {str(e)}")
    return False


@router.post("/image", status_code=status.HTTP_201_CREATED)
async def upload_image(
    file: UploadFile = File(...),
    folder: str = "slides",
    current_admin: User = Depends(get_current_admin)
):
    ext = os.path.splitext(file.filename or "")[1].lower()
    if folder == "covers":
        if ext not in ALLOWED_COVER_EXTENSIONS or file.content_type not in ALLOWED_COVER_TYPES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cover image must be JPG, PNG, or WEBP"
            )
    elif file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Только JPEG, PNG, WEBP, GIF и SVG"
        )

    content = await read_upload_with_limit(
        file,
        MAX_IMAGE_SIZE,
        "Cover image size must not exceed 3 MB",
    )

    file_extension = ext.lstrip(".") if ext else "jpg"
    unique_name = f"{uuid.uuid4().hex}.{file_extension}"
    file_key = f"{folder}/{unique_name}"

    try:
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
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in ALLOWED_BOOK_EXTENSIONS or (file.content_type and file.content_type not in ALLOWED_BOOK_TYPES):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Book file must be PDF or EPUB"
        )

    error_detail = "Book file size must not exceed 30 MB"
    if file.size is not None and file.size > MAX_BOOK_SIZE:
        raise HTTPException(status_code=413, detail=error_detail)

    file_extension = ext.lstrip(".") if ext else "pdf"
    unique_name = f"{uuid.uuid4().hex}.{file_extension}"
    file_key = f"{folder}/{unique_name}"

    with tempfile.SpooledTemporaryFile(max_size=5 * 1024 * 1024) as spooled:
        total_bytes = 0
        while chunk := await file.read(CHUNK_SIZE):
            total_bytes += len(chunk)
            if total_bytes > MAX_BOOK_SIZE:
                raise HTTPException(status_code=413, detail=error_detail)
            spooled.write(chunk)
        spooled.seek(0)

        try:
            await anyio.to_thread.run_sync(
                lambda: s3_client.upload_fileobj(
                    spooled,
                    settings.CLOUDFLARE_R2_BUCKET_NAME,
                    file_key,
                    ExtraArgs={"ContentType": file.content_type or "application/octet-stream"},
                )
            )
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Ошибка загрузки в R2: {str(e)}"
            )

    base_url = settings.CLOUDFLARE_R2_PUBLIC_DOMAIN.rstrip("/")
    file_url = f"{base_url}/{file_key}"

    return {"url": file_url}