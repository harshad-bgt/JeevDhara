import logging
from datetime import datetime
from typing import Optional
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Query
from app.config.database import get_database
from app.middleware.auth import require_roles
from app.schemas.models import RoleUpdateRequest

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/entities")
async def get_all_entities(
    role: Optional[str] = Query(None, description="Filter by role (donor, hospital, bloodbank)"),
    user: dict = Depends(require_roles(["admin"])),
):
    """
    Returns all registered users (donors, hospitals, blood banks). Admin-only.
    """
    db = get_database()
    query = {}
    if role and role != "all":
        query["role"] = role

    cursor = db.users.find(query, {"firebaseUid": 0}).sort("createdAt", -1)

    entities = []
    async for entity in cursor:
        entity["_id"] = str(entity["_id"])
        entities.append(entity)

    return {"success": True, "data": entities}


@router.get("/requests")
async def get_all_requests(
    user: dict = Depends(require_roles(["admin"])),
):
    """
    Returns all registered blood requests. Admin-only.
    """
    db = get_database()
    cursor = db.requests.find({}).sort("createdAt", -1)

    requests_list = []
    async for req in cursor:
        req["_id"] = str(req["_id"])
        requests_list.append(req)

    return {"success": True, "data": requests_list}


@router.get("/summary")
async def get_admin_summary(
    user: dict = Depends(require_roles(["admin"])),
):
    """
    Returns quick counts for admin dashboard KPI cards. Admin-only.
    """
    db = get_database()

    donors_count = await db.users.count_documents({"role": "donor"})
    hospitals_count = await db.users.count_documents({"role": "hospital"})
    bloodbanks_count = await db.users.count_documents({"role": "bloodbank"})
    active_requests_count = await db.requests.count_documents({"status": "pending"})

    return {
        "success": True,
        "summary": {
            "donors": donors_count,
            "hospitals": hospitals_count,
            "bloodBanks": bloodbanks_count,
            "activeRequests": active_requests_count,
        },
    }


@router.patch("/users/{user_id}/role")
async def update_user_role(
    user_id: str,
    payload: RoleUpdateRequest,
    admin_user: dict = Depends(require_roles(["admin"])),
):
    """
    Protected admin-only endpoint to change a user's role.
    """
    db = get_database()
    try:
        oid = ObjectId(user_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid user ID format")

    result = await db.users.update_one(
        {"_id": oid},
        {"$set": {"role": payload.role, "updatedAt": datetime.utcnow()}},
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")

    logger.info(
        f"Admin {admin_user['_id']} updated role for user {user_id} to {payload.role}"
    )
    return {"success": True, "message": f"User role updated to {payload.role}"}
