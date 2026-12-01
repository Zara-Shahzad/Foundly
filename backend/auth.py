import os
import re
from pathlib import Path
from datetime import datetime, timedelta, timezone

import jwt
from dotenv import load_dotenv
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from pwdlib import PasswordHash

from db import get_connection

load_dotenv(Path(__file__).resolve().parent / ".env")

SECRET_KEY = os.getenv("JWT_SECRET_KEY")
ALGORITHM = "HS256"
TOKEN_EXPIRE_MINUTES = 60

if not SECRET_KEY:
    raise RuntimeError("JWT_SECRET_KEY is missing from .env")

password_hasher = PasswordHash.recommended()

router = APIRouter(prefix="/auth", tags=["Authentication"])


class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: str
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: str
    password: str


def validate_email(email):
    return re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email) is not None


def create_access_token(user_id, full_name):
    expires = datetime.now(timezone.utc) + timedelta(
        minutes=TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(user_id),
        "name": full_name,
        "exp": expires
    }

    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


@router.post("/register")
def register(data: RegisterRequest):
    full_name = data.full_name.strip()
    email = data.email.strip().lower()

    if len(full_name) < 2:
        raise HTTPException(status_code=400, detail="Enter a valid full name")

    if not validate_email(email):
        raise HTTPException(status_code=400, detail="Enter a valid email")

    connection = get_connection()

    try:
        existing_user = connection.execute(
            "SELECT id FROM users WHERE email = ?",
            (email,)
        ).fetchone()

        if existing_user:
            raise HTTPException(
                status_code=409,
                detail="An account with this email already exists"
            )

        hashed_password = password_hasher.hash(data.password)

        cursor = connection.execute(
            """
            INSERT INTO users (full_name, email, password_hash)
            VALUES (?, ?, ?)
            """,
            (full_name, email, hashed_password)
        )

        connection.commit()
        user_id = cursor.lastrowid

        return {
            "message": "Account created successfully",
            "user": {
                "id": user_id,
                "full_name": full_name,
                "email": email
            }
        }

    finally:
        connection.close()


@router.post("/login")
def login(data: LoginRequest):
    email = data.email.strip().lower()

    connection = get_connection()

    try:
        user = connection.execute(
            "SELECT * FROM users WHERE email = ?",
            (email,)
        ).fetchone()

        if not user or not password_hasher.verify(
            data.password, user["password_hash"]
        ):
            raise HTTPException(
                status_code=401,
                detail="Incorrect email or password"
            )

        token = create_access_token(user["id"], user["full_name"])

        return {
            "message": "Login successful",
            "access_token": token,
            "token_type": "bearer",
            "user": {
                "id": user["id"],
                "full_name": user["full_name"],
                "email": user["email"]
            }
        }

    finally:
        connection.close()

from fastapi import Depends
from security import get_current_user


@router.get("/me")
def get_my_profile(current_user: dict = Depends(get_current_user)):
    return {
        "message": "Authenticated user",
        "user": current_user
    }

class ProfileUpdateRequest(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=100)
    phone: str | None = Field(default=None, max_length=30)
    student_id: str | None = Field(default=None, max_length=50)
    program: str | None = Field(default=None, max_length=100)
    residence: str | None = Field(default=None, max_length=150)


@router.put("/profile")
def update_my_profile(
    data: ProfileUpdateRequest,
    current_user: dict = Depends(get_current_user)
):
    updates = data.dict(exclude_unset=True)

    if not updates:
        raise HTTPException(
            status_code=400,
            detail="No profile information provided"
        )

    if "full_name" in updates:
        updates["full_name"] = updates["full_name"].strip()

        if len(updates["full_name"]) < 2:
            raise HTTPException(
                status_code=400,
                detail="Name must contain at least 2 characters"
            )

    allowed_columns = {
        "full_name", "phone", "student_id", "program", "residence"
    }

    updates = {
        key: value.strip() if value is not None else None
        for key, value in updates.items()
        if key in allowed_columns
    }

    connection = get_connection()

    try:
        set_clause = ", ".join(
            f"{column} = ?" for column in updates
        )

        values = list(updates.values())
        values.append(current_user["id"])

        connection.execute(
            f"UPDATE users SET {set_clause} WHERE id = ?",
            values
        )
        connection.commit()

        user = connection.execute(
            """
            SELECT id, full_name, email, phone, student_id, program, residence
            FROM users WHERE id = ?
            """,
            (current_user["id"],)
        ).fetchone()

        return {
            "message": "Profile updated successfully",
            "user": dict(user)
        }

    finally:
        connection.close()
