import logging
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Body
from app.schemas.models import UserCreate, UserProfileUpdate
from app.config.database import get_database
from app.middleware.auth import get_current_user_token, get_current_user, require_roles
from app.services.geocoding_service import geocode_address

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/register")
async def register_user(
    user_data: UserCreate,
    decoded_token: dict = Depends(get_current_user_token),
):
    db = get_database()

    # Ensure firebaseUid matches the verified token
    if user_data.firebaseUid != decoded_token.get("uid"):
        raise HTTPException(status_code=403, detail="Token mismatch")

    existing_user = await db.users.find_one({"firebaseUid": user_data.firebaseUid})
    if existing_user:
        raise HTTPException(status_code=400, detail="User already registered")

    # Geocode location
    if user_data.location:
        try:
            coords = await geocode_address(user_data.location)
            user_data.coordinates = coords
        except Exception:
            pass

    user_dict = user_data.model_dump(exclude_unset=True)
    # Server-controlled defaults (never trust client-supplied privilege/status)
    user_dict["preliminaryStatus"] = "Pending"
    user_dict["isVerified"] = user_data.role == "donor"
    user_dict["createdAt"] = datetime.utcnow()
    user_dict["updatedAt"] = datetime.utcnow()

    result = await db.users.insert_one(user_dict)
    logger.info(f"Registered user id={result.inserted_id} role={user_data.role}")

    return {
        "success": True,
        "message": "User registered successfully",
        "userId": str(result.inserted_id),
    }


@router.get("/profile")
async def get_profile(user: dict = Depends(get_current_user)):
    user["_id"] = str(user["_id"])
    return {"success": True, "user": user}


@router.put("/profile")
async def update_profile(
    profile_updates: UserProfileUpdate,
    user: dict = Depends(get_current_user),
):
    db = get_database()

    updates = profile_updates.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No valid profile fields provided")

    updates["updatedAt"] = datetime.utcnow()

    if "location" in updates and updates["location"] != user.get("location"):
        try:
            coords = await geocode_address(updates["location"])
            updates["coordinates"] = coords
        except Exception:
            pass

    await db.users.update_one({"_id": user["_id"]}, {"$set": updates})
    logger.info(f"Updated profile for user id={user['_id']}")

    updated_user = await db.users.find_one({"_id": user["_id"]})
    if not updated_user:
        raise HTTPException(status_code=404, detail="User not found")
    updated_user["_id"] = str(updated_user["_id"])
    return {"success": True, "user": updated_user}


@router.post("/health-checkup")
async def add_health_checkup(
    checkup_data: dict = Body(...),
    user: dict = Depends(get_current_user),
):
    db = get_database()

    allowed_fields = {
        "weight",
        "hemoglobin",
        "currentHealthCondition",
        "majorMedicalConditions",
        "currentMedications",
        "recentIllnessOrSurgery",
        "recentTattooOrPiercing",
        "pregnancyStatus",
        "lastDonationDate",
        "donationType",
    }
    sanitized = {k: v for k, v in checkup_data.items() if k in allowed_fields}
    sanitized["checkupDate"] = datetime.utcnow()

    status_val = "Eligible"
    if sanitized.get("currentHealthCondition") != "Healthy":
        status_val = "Temporarily Deferred"
    if sanitized.get("recentIllnessOrSurgery") or sanitized.get("recentTattooOrPiercing"):
        status_val = "Temporarily Deferred"

    sanitized["computedStatus"] = status_val

    updates = {
        "lastHealthCheckupDate": datetime.utcnow(),
        "updatedAt": datetime.utcnow(),
        "preliminaryStatus": status_val,
    }
    for field in allowed_fields:
        if field in sanitized:
            updates[field] = sanitized[field]

    reasons = []
    if status_val == "Temporarily Deferred":
        reasons.append("Deferred based on recent health checkup parameters.")
    updates["preliminaryReasons"] = reasons

    await db.users.update_one(
        {"_id": user["_id"]},
        {
            "$set": updates,
            "$push": {
                "healthCheckupHistory": {
                    "$each": [sanitized],
                    "$position": 0,
                }
            },
        },
    )

    updated_user = await db.users.find_one({"_id": user["_id"]})
    if not updated_user:
        raise HTTPException(status_code=404, detail="User not found")
    updated_user["_id"] = str(updated_user["_id"])
    return {"success": True, "user": updated_user}


@router.put("/bloodbank-inventory")
async def update_bloodbank_inventory(
    inventory_data: dict = Body(...),
    user: dict = Depends(require_roles(["hospital", "bloodbank"])),
):
    """
    Update blood unit inventory for hospitals and blood banks.
    Expected body: {"availableUnits": {"A+": 10, "B+": 5, ...}}
    """
    db = get_database()

    if user.get("verificationStatus") == "rejected" or user.get("isSuspended"):
        raise HTTPException(status_code=403, detail="Institution account is suspended or rejected")

    raw_units = inventory_data.get("availableUnits", {})
    if not isinstance(raw_units, dict):
        raise HTTPException(
            status_code=400,
            detail="availableUnits must be an object mapping blood groups to counts",
        )

    valid_groups = {"A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"}
    available_units = {}
    for blood_group, count in raw_units.items():
        if blood_group not in valid_groups:
            raise HTTPException(status_code=400, detail=f"Invalid blood group: {blood_group}")
        try:
            parsed_count = int(count)
        except (TypeError, ValueError):
            raise HTTPException(status_code=400, detail=f"Invalid unit count for {blood_group}")
        if parsed_count < 0 or parsed_count > 10000:
            raise HTTPException(
                status_code=400,
                detail=f"Unit count for {blood_group} must be between 0 and 10000",
            )
        available_units[blood_group] = parsed_count

    await db.users.update_one(
        {"_id": user["_id"]},
        {
            "$set": {
                "availableUnits": available_units,
                "updatedAt": datetime.utcnow(),
            }
        },
    )
    logger.info(f"Updated blood inventory for institution id={user['_id']}")

    return {"success": True, "message": "Inventory updated successfully"}
