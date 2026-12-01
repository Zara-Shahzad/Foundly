import json
import os
import re
from difflib import SequenceMatcher
from pathlib import Path

from dotenv import load_dotenv
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from google import genai
from google.genai import types

from db import get_connection
from security import get_current_user

load_dotenv(Path(__file__).resolve().parent / ".env")

router = APIRouter(prefix="/scanner", tags=["AI Scanner"])

ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_FILE_SIZE = 5 * 1024 * 1024
MODEL_NAME = "gemini-3.5-flash-lite"

IMAGE_MIME_TYPES = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
}


def normalize(value):
    return re.sub(r"\s+", " ", str(value or "").lower()).strip()


def text_similarity(first, second):
    first = normalize(first)
    second = normalize(second)

    if not first or not second:
        return 0.0

    sequence_score = SequenceMatcher(None, first, second).ratio()
    first_words = set(first.split())
    second_words = set(second.split())
    union = first_words | second_words
    overlap = len(first_words & second_words) / len(union) if union else 0

    return (sequence_score * 0.6) + (overlap * 0.4)


def calculate_match_score(extracted, report):
    extracted_name = normalize(extracted.get("item_name", ""))
    report_name = normalize(report.get("item_name", ""))
    extracted_category = normalize(extracted.get("category", ""))
    report_category = normalize(report.get("category", ""))

    if (
        extracted_category
        and report_category
        and extracted_category != report_category
        and extracted_category != "other"
        and report_category != "other"
    ):
        return 0

    if extracted_name and report_name:
        color_words = {
            "black", "white", "red", "blue", "green",
            "yellow", "brown", "pink", "purple", "orange",
            "grey", "gray", "silver", "gold", "beige",
            "maroon", "navy"
        }

        extracted_words = set(extracted_name.split()) - color_words
        report_words = set(report_name.split()) - color_words
        shared_words = extracted_words & report_words
        all_words = extracted_words | report_words

        name_score = len(shared_words) / len(all_words) if all_words else 0

        if name_score < 0.35:
            return 0

    weights = {
        "item_name": 35,
        "category": 25,
        "color": 10,
        "brand": 10,
        "description": 20,
    }

    total_weight = 0
    weighted_score = 0

    for field, weight in weights.items():
        extracted_value = normalize(extracted.get(field, ""))
        report_value = normalize(report.get(field, ""))

        if not extracted_value or not report_value:
            continue

        total_weight += weight

        if field == "category":
            similarity = 1.0 if extracted_value == report_value else 0.5
        else:
            similarity = text_similarity(extracted_value, report_value)

        weighted_score += similarity * weight

    if total_weight == 0:
        return 0

    return round((weighted_score / total_weight) * 100)


def extract_item_details(image_bytes, mime_type):
    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="Gemini API key is not configured"
        )

    prompt = """
    Analyze this image of a personal item.

    Extract the following information:
    - item_name: short, specific item name
    - category: choose exactly one of Electronics, Cards & IDs,
      Accessories, Books & Notes, Clothing, Keys, Bags, Other
    - color: visible main color
    - brand: visible brand, or empty string if unknown
    - description: short description of visible features

    Do not invent details that cannot be identified.
    Use an empty string when information is unknown.

    Return only valid JSON in this exact structure:
    {
      "item_name": "",
      "category": "",
      "color": "",
      "brand": "",
      "description": ""
    }
    """

    try:
        client = genai.Client(api_key=api_key)

        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=[
                types.Part.from_bytes(
                    data=image_bytes,
                    mime_type=mime_type,
                ),
                prompt,
            ],
            config=types.GenerateContentConfig(
                response_mime_type="application/json"
            ),
        )

        extracted = json.loads(response.text)

        fields = [
            "item_name",
            "category",
            "color",
            "brand",
            "description",
        ]

        extracted = {
            field: str(extracted.get(field) or "").strip()
            for field in fields
        }

        if not extracted["item_name"]:
            raise ValueError("Item name could not be identified")

        return extracted

    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(
            status_code=502,
            detail=f"AI image analysis failed: {str(error)}"
        )


def find_matches(extracted):
    connection = get_connection()

    try:
        rows = connection.execute(
            """
            SELECT id, report_type, item_name, category, color,
                   brand, description, location
            FROM reports
            WHERE report_type = 'found' AND status = 'active'
            ORDER BY created_at DESC
            LIMIT 100
            """
        ).fetchall()

        matches = []

        for row in rows:
            report = dict(row)
            score = calculate_match_score(extracted, report)

            if score >= 35:
                matches.append({
                    "id": report["id"],
                    "report_type": report["report_type"],
                    "item_name": report["item_name"],
                    "category": report["category"] or "",
                    "color": report["color"] or "",
                    "brand": report["brand"] or "",
                    "description": report["description"] or "",
                    "location": report["location"] or "",
                    "match_score": score,
                })

        matches.sort(
            key=lambda item: item["match_score"],
            reverse=True
        )

        return matches[:5]

    finally:
        connection.close()


def get_user_id(current_user):
    user_id = current_user.get("id") or current_user.get("user_id")

    if user_id is None:
        raise HTTPException(
            status_code=401,
            detail="Unable to identify the logged-in user"
        )

    return user_id


@router.post("/scan")
async def scan_item_image(
    report_type: str = Form(...),
    image: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
):
    if report_type not in ("lost", "found"):
        raise HTTPException(
            status_code=400,
            detail="Invalid report type"
        )

    if image.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Please upload a JPG, PNG or WEBP image"
        )

    image_bytes = await image.read(MAX_FILE_SIZE + 1)

    if not image_bytes:
        raise HTTPException(
            status_code=400,
            detail="Uploaded image is empty"
        )

    if len(image_bytes) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=400,
            detail="Image must be smaller than 5 MB"
        )

    extracted = extract_item_details(image_bytes, image.content_type)

    # Only Lost reports search existing Found reports.
    matches = find_matches(extracted) if report_type == "lost" else []

    return {
        "message": "Image analyzed successfully",
        "extracted": extracted,
        "matches": matches,
    }


@router.post("/rescan/{report_id}")
async def rescan_lost_report(
    report_id: int,
    current_user: dict = Depends(get_current_user),
):
    user_id = get_user_id(current_user)
    connection = get_connection()

    try:
        report = connection.execute(
            """
            SELECT id, user_id, report_type, image_path,
                   item_name, category, color, brand, description
            FROM reports
            WHERE id = ? AND user_id = ?
            """,
            (report_id, user_id),
        ).fetchone()
    finally:
        connection.close()

    if not report:
        raise HTTPException(
            status_code=404,
            detail="Report not found or you do not have permission to access it"
        )

    report = dict(report)

    if report["report_type"] != "lost":
        raise HTTPException(
            status_code=400,
            detail="Only Lost reports can be rescanned"
        )

    if not report["image_path"]:
        raise HTTPException(
            status_code=400,
            detail="This report does not have a saved image"
        )

    image_path = Path(report["image_path"])
    mime_type = IMAGE_MIME_TYPES.get(image_path.suffix.lower())

    if not mime_type:
        raise HTTPException(
            status_code=400,
            detail="The saved image format is not supported"
        )

    if not image_path.is_file():
        raise HTTPException(
            status_code=404,
            detail="The saved report image could not be found"
        )

    image_bytes = image_path.read_bytes()

    if not image_bytes:
        raise HTTPException(
            status_code=400,
            detail="The saved image is empty"
        )

    if len(image_bytes) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=400,
            detail="The saved image exceeds the 5 MB limit"
        )

    image_extracted = extract_item_details(image_bytes, mime_type)

    # Prefer the details already saved in the user's Lost report.
    # Use image extraction only when a saved field is empty.
    extracted = {
        "item_name": report.get("item_name") or image_extracted.get("item_name", ""),
        "category": report.get("category") or image_extracted.get("category", ""),
        "color": report.get("color") or image_extracted.get("color", ""),
        "brand": report.get("brand") or image_extracted.get("brand", ""),
        "description": report.get("description") or image_extracted.get("description", ""),
    }

    matches = find_matches(extracted)

    return {
        "message": "Lost report rescanned successfully",
        "extracted": extracted,
        "matches": matches,
    }
