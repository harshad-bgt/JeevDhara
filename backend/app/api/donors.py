from datetime import datetime
import random
from fastapi import APIRouter, Depends
from app.config.database import get_database
from app.middleware.auth import get_current_user
from app.services.matching_service import extract_coordinates

router = APIRouter()


def _mask_name(name: str | None) -> str:
    if not name or not name.strip():
        return "Verified Donor"
    parts = name.strip().split()
    return " ".join(f"{p[0].upper()}***" for p in parts if p)


def _approximate_location(location: str | None) -> str:
    if not location:
        return "Approximate Zone"
    parts = [p.strip() for p in location.split(",") if p.strip()]
    return parts[-1] if len(parts) > 1 else parts[0]


@router.get("/live")
async def get_live_donors():
    """
    Returns public list of active donors (masked & jittered) and participating institutions.
    Never exposes exact donor coordinates, full names, contact info, or medical records.
    """
    db = get_database()
    cursor = db.users.find(
        {
            "role": "donor",
            "isAvailable": True,
            "isPublicOnMap": {"$ne": False},
            "preliminaryStatus": {"$ne": "Temporarily Deferred"},
            "coordinates": {"$exists": True},
        },
        {
            "name": 1,
            "bloodGroup": 1,
            "coordinates": 1,
            "location": 1,
            "preliminaryStatus": 1,
            "isAvailable": 1,
        },
    ).limit(50)

    donors = []
    async for donor in cursor:
        coords = extract_coordinates(donor)
        jittered_coords = None
        if coords:
            lat, lng = coords
            jittered_coords = {
                "lat": round(lat + random.uniform(-0.015, 0.015), 3),
                "lng": round(lng + random.uniform(-0.015, 0.015), 3),
            }

        donors.append(
            {
                "_id": str(donor["_id"]),
                "name": _mask_name(donor.get("name")),
                "bloodGroup": donor.get("bloodGroup"),
                "location": _approximate_location(donor.get("location")),
                "coordinates": jittered_coords,
                "preliminaryStatus": donor.get("preliminaryStatus"),
                "isAvailable": bool(donor.get("isAvailable", False)),
            }
        )

    # Fetch institutions separately (Hospitals and Blood Banks)
    inst_cursor = db.users.find(
        {"role": {"$in": ["hospital", "bloodbank"]}, "coordinates": {"$exists": True}},
        {
            "name": 1,
            "hospitalName": 1,
            "bloodBankName": 1,
            "role": 1,
            "coordinates": 1,
            "location": 1,
            "availableUnits": 1,
            "updatedAt": 1,
        },
    ).limit(50)

    institutions = []
    async for inst in inst_cursor:
        inst["_id"] = str(inst["_id"])
        institutions.append(inst)

    return {"success": True, "donors": donors, "institutions": institutions}


@router.get("/impact-stats")
async def get_public_impact_stats():
    """
    Public aggregated impact stats for landing page.
    Queries real database counts without exposing private user data.
    """
    db = get_database()
    donors_count = await db.users.count_documents({"role": "donor"})
    centres_count = await db.users.count_documents(
        {"role": {"$in": ["hospital", "bloodbank"]}}
    )
    active_requests_count = await db.requests.count_documents({"status": "pending"})
    fulfilled_requests_count = await db.requests.count_documents(
        {"status": {"$in": ["fulfilled", "accepted", "completed"]}}
    )

    return {
        "success": True,
        "impact": {
            "registeredDonors": donors_count,
            "participatingCentres": centres_count,
            "activeRequests": active_requests_count,
            "fulfilledRequests": fulfilled_requests_count,
        },
    }


@router.patch("/availability")
async def toggle_availability(user: dict = Depends(get_current_user)):
    db = get_database()
    current_status = user.get("isAvailable", False)
    new_status = not current_status

    await db.users.update_one(
        {"_id": user["_id"]},
        {
            "$set": {
                "isAvailable": new_status,
                "lastAvailableChangedAt": datetime.utcnow(),
            }
        },
    )

    return {"success": True, "isAvailable": new_status}
