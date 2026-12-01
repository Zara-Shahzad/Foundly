from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from db import initialize_database
from auth import router as auth_router
from reports import router as reports_router
from scanner import router as scanner_router

app = FastAPI(
    title="University Lost and Found API",
    description="Backend API for University Lost and Found AI",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
    "http://localhost:5173",
    "http://localhost:8443",
],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(reports_router)
app.include_router(scanner_router)


@app.on_event("startup")
def startup_event():
    initialize_database()


@app.get("/")
def home():
    return {"message": "University Lost and Found API is running!"}


@app.get("/health")
def health_check():
    return {"status": "healthy"}

