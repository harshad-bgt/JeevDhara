import asyncio
import logging
import os
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import firebase_admin
from firebase_admin import auth
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token
from app.config.firebase import initialize_firebase
from app.config.database import get_database

logger = logging.getLogger(__name__)

security = HTTPBearer()

# Initialize Firebase on load
initialize_firebase()

_google_request = google_requests.Request()


def _is_production() -> bool:
    return os.environ.get("ENVIRONMENT", "development").strip().lower() == "production"


def _verify_token_sync(token: str) -> dict:
    if not token or len(token) < 20:
        raise ValueError("Malformed bearer token")

    if firebase_admin._apps:
        return auth.verify_id_token(token, check_revoked=True)

    # Fail closed in production if Firebase Admin SDK is not configured
    if _is_production():
        raise RuntimeError(
            "Firebase Admin SDK is required in production but is not configured."
        )

    project_id = os.environ.get("FIREBASE_PROJECT_ID")
    if not project_id:
        raise RuntimeError(
            "Neither Firebase Admin credentials nor FIREBASE_PROJECT_ID is configured."
        )

    decoded = google_id_token.verify_firebase_token(
        token, _google_request, audience=project_id
    )
    expected_issuer = f"https://securetoken.google.com/{project_id}"
    if decoded.get("iss") != expected_issuer:
        raise ValueError("Invalid token issuer")
    if decoded.get("aud") != project_id:
        raise ValueError("Invalid token audience")

    if "uid" not in decoded:
        decoded["uid"] = decoded.get("user_id") or decoded.get("sub")
    if not decoded.get("uid"):
        raise ValueError("Token missing subject UID")
    return decoded


async def get_current_user_token(
    credentials: HTTPAuthorizationCredentials = Depends(security),
):
    """
    Verifies the Firebase ID token and returns the decoded token payload.
    """
    token = credentials.credentials
    try:
        decoded_token = await asyncio.to_thread(_verify_token_sync, token)
        return decoded_token
    except RuntimeError as e:
        logger.error(f"Auth configuration error: {e}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication service is not properly configured",
        )
    except Exception as e:
        logger.warning(f"Rejected Firebase token: {e}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )


async def get_current_user(decoded_token: dict = Depends(get_current_user_token)):
    """
    Retrieves the user from the database based on the verified Firebase UID.
    """
    uid = decoded_token.get("uid")
    if not uid:
        raise HTTPException(status_code=401, detail="Invalid token payload")

    db = get_database()
    user = await db.users.find_one({"firebaseUid": uid})

    if not user:
        raise HTTPException(status_code=404, detail="User not found in database")

    return user


def require_roles(allowed_roles: list[str]):
    """
    Dependency generator to restrict access to specific roles.
    """
    async def role_checker(user: dict = Depends(get_current_user)):
        if user.get("role") not in allowed_roles:
            logger.warning(
                f"Unauthorized role access attempt: uid={user.get('_id')} role={user.get('role')} required={allowed_roles}"
            )
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Operation not permitted. Required roles: {allowed_roles}",
            )
        return user

    return role_checker
