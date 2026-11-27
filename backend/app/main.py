from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from pymongo.errors import PyMongoError
import firebase_admin
import os

# Load environment variables
load_dotenv()

from app.config.database import ping_database

# Create FastAPI app
app = FastAPI(
    title="JeevDhara API",
    description="JeevDhara — Every Drop Carries Life (AI-Powered Blood Lifeline Backend)",
    version="2.0.0"
)

# CORS setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify frontend domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(PyMongoError)
async def pymongo_exception_handler(request: Request, exc: PyMongoError):
    return JSONResponse(
        status_code=503,
        content={
            "success": False,
            "detail": f"Database service unavailable: {exc}",
        },
    )


from app.api import auth, donors, requests, admin

app.include_router(auth.router, prefix="/api/auth", tags=["Auth"])
app.include_router(auth.router, prefix="/api/users", tags=["Users (Legacy)"])
app.include_router(donors.router, prefix="/api/donors", tags=["Donors"])
app.include_router(requests.router, prefix="/api/requests", tags=["Requests"])
app.include_router(admin.router, prefix="/api/admin", tags=["Admin Panel"])


@app.get("/")
async def root():
    return {"message": "Welcome to JeevDhara API", "tagline": "Every Drop Carries Life."}

@app.get("/api/health")
async def health_check():
    db_ok, db_error = await ping_database()
    if firebase_admin._apps:
        auth_mode = "firebase_admin"
    elif os.environ.get("FIREBASE_PROJECT_ID"):
        auth_mode = "public_jwt_verification"
    else:
        auth_mode = "unconfigured"

    return {
        "status": "healthy" if db_ok else "degraded",
        "service": "JeevDhara Backend",
        "database": "connected" if db_ok else f"disconnected ({db_error})",
        "auth": auth_mode,
    }
