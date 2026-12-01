from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form

from db import get_connection
from security import get_current_user

router = APIRouter(prefix="/reports", tags=["Reports"])

UPLOAD_DIR = Path(__file__).resolve().parent / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}


@router.post("/{report_type}")
async def create_report(
    report_type: str,
    item_name: str = Form(...),
    category: str = Form("Other"),
    color: str = Form(""),
    brand: str = Form(""),
    description: str = Form(""),
    location: str = Form(""),
    item_date: str = Form(""),
    image: UploadFile | None = File(None),
    current_user: dict = Depends(get_current_user)
):
    if report_type not in ("lost", "found"):
        raise HTTPException(
            status_code=400,
            detail="Report type must be lost or found"
        )

    item_name = item_name.strip()

    if not item_name:
        raise HTTPException(status_code=400, detail="Item name is required")

    image_path = None

    if image and image.filename:
        extension = Path(image.filename).suffix.lower()

        if extension not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail="Only JPG, JPEG, PNG and WEBP images are allowed"
            )

        contents = await image.read()

        if len(contents) > 5 * 1024 * 1024:
            raise HTTPException(
                status_code=400,
                detail="Image size must be 5 MB or less"
            )

        filename = f"{uuid4().hex}{extension}"
        destination = UPLOAD_DIR / filename
        destination.write_bytes(contents)
        image_path = str(destination)

    connection = get_connection()

    try:
        cursor = connection.execute(
            """
            INSERT INTO reports (
                user_id, report_type, item_name, category,
                color, brand, description, location,
                item_date, image_path
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                current_user["id"], report_type, item_name,
                category, color, brand, description,
                location, item_date, image_path
            )
        )

        connection.commit()

        report = connection.execute(
            "SELECT * FROM reports WHERE id = ?",
            (cursor.lastrowid,)
        ).fetchone()

        return {
            "message": "Report created successfully",
            "report": dict(report)
        }

    finally:
        connection.close()


@router.get("/my")
def get_my_reports(current_user: dict = Depends(get_current_user)):
    connection = get_connection()

    try:
        reports = connection.execute(
            """
            SELECT * FROM reports
            WHERE user_id = ?
            ORDER BY created_at DESC
            """,
            (current_user["id"],)
        ).fetchall()

        return {"reports": [dict(report) for report in reports]}

    finally:
        connection.close()


@router.delete("/{report_id}")
def delete_report(
    report_id: int,
    current_user: dict = Depends(get_current_user)
):
    connection = get_connection()

    try:
        report = connection.execute(
            """
            SELECT * FROM reports
            WHERE id = ? AND user_id = ?
            """,
            (report_id, current_user["id"])
        ).fetchone()

        if not report:
            raise HTTPException(
                status_code=404,
                detail="Report not found"
            )

        connection.execute(
            "DELETE FROM reports WHERE id = ? AND user_id = ?",
            (report_id, current_user["id"])
        )
        connection.commit()

        if report["image_path"]:
            image_file = Path(report["image_path"])
            if image_file.exists():
                image_file.unlink()

        return {"message": "Report deleted successfully"}

    finally:
        connection.close()
