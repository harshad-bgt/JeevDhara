import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from pymongo.errors import PyMongoError
import firebase_admin

# Load environment variables
load_dotenv()

from app.config.database import ping_database, close_mongo_connection
from app.api import auth, donors, requests, admin


def get_allowed_origins() -> list[str]:
    """
    Reads ALLOWED_ORIGINS from environment.
    Never returns wildcard '*' when allow_credentials=True.
    In non-production environments without ALLOWED_ORIGINS, falls back to local Vite origins.
    """
    raw = os.environ.get("ALLOWED_ORIGINS", "").strip()
    if raw:
        origins = [o.strip().rstrip("/") for o in raw.split(",") if o.strip() and o.strip() != "*"]
        if origins:
            return origins

    env = os.environ.get("ENVIRONMENT", "development").strip().lower()
    if env == "production":
        return []

    return ["http://localhost:5173", "http://127.0.0.1:5173"]


@asynccontextmanager
async def lifespan(_: FastAPI):
    yield
    close_mongo_connection()


app = FastAPI(
    title="JeevDhara API",
    description="JeevDhara — Every Drop Carries Life (Blood Coordination Platform)",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_allowed_origins(),
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.exception_handler(PyMongoError)
async def pymongo_exception_handler(request: Request, exc: PyMongoError):
    return JSONResponse(
        status_code=503,
        content={
            "success": False,
            "detail": "Database service temporarily unavailable.",
        },
    )


app.include_router(auth.router, prefix="/api/auth", tags=["Auth"])
app.include_router(auth.router, prefix="/api/users", tags=["Users (Legacy)"])
app.include_router(donors.router, prefix="/api/donors", tags=["Donors"])
app.include_router(requests.router, prefix="/api/requests", tags=["Requests"])
app.include_router(admin.router, prefix="/api/admin", tags=["Admin Panel"])


@app.get("/")
async def root():
    return {"message": "Welcome to JeevDhara API", "tagline": "Every Drop Carries Life."}


@app.get("/healthz")
async def healthz():
    db_ok, _ = await ping_database()
    if not db_ok:
        return JSONResponse(
            status_code=503,
            content={"status": "degraded", "database": "disconnected"},
        )
    return {"status": "ok", "database": "connected"}


@app.get("/api/health")
async def health_check():
    db_ok, _ = await ping_database()
    env = os.environ.get("ENVIRONMENT", "development").strip().lower()
    if firebase_admin._apps:
        auth_mode = "firebase_admin"
    elif env != "production" and os.environ.get("FIREBASE_PROJECT_ID"):
        auth_mode = "public_jwt_verification"
    else:
        auth_mode = "unconfigured"

    return {
        "status": "healthy" if db_ok else "degraded",
        "service": "JeevDhara Backend",
        "database": "connected" if db_ok else "disconnected",
        "auth": auth_mode,
    }


@app.head("/api/health")
async def health_check_head():
    return Response(status_code=200)
