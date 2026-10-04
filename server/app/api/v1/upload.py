import uuid
import shutil
import os
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, status

from app.api.deps import get_current_admin
from app.models.user import User

router = APIRouter()

@router.post("/image", status_code=status.HTTP_201_CREATED)
async def upload_image(file: UploadFile = File(...), folder: str = "slides", current_admin: User = Depends(get_current_admin)):
    if file.content_type not in ["image/jpeg", "image/png", "image/webp"]:
        raise HTTPException(status_code=400, detail="Только JPEG, PNG и WEBP")

    target_dir = f"uploads/{folder}"
    os.makedirs(target_dir, exist_ok=True)

    file_extension = file.filename.split(".")[-1]
    unique_name = f"{uuid.uuid4().hex}.{file_extension}"
    file_path = os.path.join(target_dir, unique_name)

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    return {"url": f"/static/{folder}/{unique_name}"}