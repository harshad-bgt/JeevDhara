import logging
import random
import time
from collections import defaultdict
from datetime import datetime, timedelta
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field
from app.schemas.models import (
    ALLOWED_BLOOD_GROUPS,
    BloodRequestCreate,
    NotificationResponseAction,
    SafeMatchDonor,
    SharedContactsResponse,
    SharedDonorContact,
    SharedRequesterContact,
)
from app.config.database import get_database
from app.middleware.auth import get_current_user, require_roles
from app.services.geocoding_service import geocode_address
from app.services.matching_service import haversine_distance, is_blood_compatible, extract_coordinates
from app.services.ai_service import evaluate_donor_match
from app.services.notification_service import create_notification

logger = logging.getLogger(__name__)
router = APIRouter()

# In-memory sliding window rate limiter for matching endpoint
_MATCH_RATE_WINDOW_SEC = 60
_MATCH_RATE_MAX_CALLS = 15
_match_rate_buckets: dict[str, list[float]] = defaultdict(list)


def _enforce_match_rate_limit(key: str) -> None:
    now = time.monotonic()
    bucket = [t for t in _match_rate_buckets[key] if now - t < _MATCH_RATE_WINDOW_SEC]
    if len(bucket) >= _MATCH_RATE_MAX_CALLS:
        raise HTTPException(
            status_code=429,
            detail="Rate limit exceeded for donor matching. Please wait before retrying.",
        )
    bucket.append(now)
    _match_rate_buckets[key] = bucket


def _mask_name(name: str | None) -> str:
    if not name or not name.strip():
        return "Verified Donor"
    parts = name.strip().split()
    return " ".join(f"{p[0].upper()}***" for p in parts if p)


def _approximate_location(location: str | None) -> str:
    if not location:
        return "Verified Zone"
    parts = [p.strip() for p in location.split(",") if p.strip()]
    return parts[-1] if len(parts) > 1 else parts[0]


class MatchRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    bloodGroup: ALLOWED_BLOOD_GROUPS
    hospitalAddress: str = Field(..., min_length=2, max_length=240)


@router.post("/create")
async def create_request(
    request_data: BloodRequestCreate,
    user: dict = Depends(get_current_user),
):
    db = get_database()

    req_dict = request_data.model_dump()
    req_dict["requesterId"] = str(user["_id"])
    req_dict["status"] = "pending"
    req_dict["createdAt"] = datetime.utcnow()
    req_dict["updatedAt"] = datetime.utcnow()

    coords = {"lat": 13.0827, "lng": 80.2707}
    try:
        coords = await geocode_address(req_dict["hospitalAddress"])
    except Exception:
        pass
    req_dict["coordinates"] = coords

    result = await db.requests.insert_one(req_dict)
    req_id = str(result.inserted_id)
    logger.info(f"Created blood request id={req_id} by user={user['_id']} group={req_dict['bloodGroup']}")

    # Explicit projection: only fetch fields needed for matching and notification
    cursor = db.users.find(
        {
            "role": "donor",
            "isAvailable": True,
            "consentToContact": {"$ne": False},
            "preliminaryStatus": {"$ne": "Temporarily Deferred"},
            "_id": {"$ne": user["_id"]},
            "coordinates": {"$exists": True},
        },
        {
            "name": 1,
            "bloodGroup": 1,
            "location": 1,
            "coordinates": 1,
            "preliminaryStatus": 1,
            "lastAvailableChangedAt": 1,
            "lastDonationDate": 1,
        },
    )

    matched_donors = []

    async for donor in cursor:
        if not is_blood_compatible(req_dict["bloodGroup"], donor.get("bloodGroup")):
            continue

        donor_coords = extract_coordinates(donor)
        if not donor_coords:
            continue
        donor_lat, donor_lng = donor_coords

        dist = haversine_distance(coords["lat"], coords["lng"], donor_lat, donor_lng)
        if dist > 50:
            continue

        score = evaluate_donor_match(req_dict, donor, dist)

        await create_notification(
            str(donor["_id"]),
            req_id,
            "emergency_request",
            "Emergency Blood Request",
            f"{req_dict['unitsRequired']} units of {req_dict['bloodGroup']} needed urgently at {req_dict['hospitalAddress']}",
            data={
                "distanceKm": round(dist, 2),
                "aiMatchScore": score,
                "patientName": req_dict["patientName"],
                "bloodGroup": req_dict["bloodGroup"],
                "urgency": req_dict["urgency"],
                "hospitalAddress": req_dict["hospitalAddress"],
                "unitsRequired": req_dict["unitsRequired"],
            },
        )

        matched_donors.append(
            {
                "donorId": str(donor["_id"]),
                "name": _mask_name(donor.get("name")),
                "location": _approximate_location(donor.get("location")),
                "distance": round(dist, 2),
                "distanceKm": round(dist, 2),
                "aiMatchScore": score,
                "bloodGroup": donor.get("bloodGroup"),
                "preliminaryStatus": donor.get("preliminaryStatus"),
            }
        )

    matched_donors.sort(key=lambda x: x["aiMatchScore"], reverse=True)

    return {
        "success": True,
        "message": "Request created and donors notified",
        "requestId": req_id,
        "matchedDonors": matched_donors,
    }


@router.post("/match")
async def quick_match(
    payload: MatchRequest,
    request: Request,
    user: dict = Depends(require_roles(["donor", "hospital", "bloodbank", "admin"])),
):
    """
    Authenticated, rate-limited donor proximity match.
    Returns privacy-safe SafeMatchDonor summaries with zero PII or medical records.
    """
    client_ip = request.client.host if request.client else "unknown"
    _enforce_match_rate_limit(f"{user['_id']}:{client_ip}")

    db = get_database()

    coords = {"lat": 13.0827, "lng": 80.2707}
    try:
        coords = await geocode_address(payload.hospitalAddress)
    except Exception:
        pass

    mock_req = {
        "bloodGroup": payload.bloodGroup,
        "urgency": "High",
        "unitsRequired": 1,
        "createdAt": datetime.utcnow(),
    }

    # Explicit projection: never fetch PII, phone, email, or health/medical fields
    cursor = db.users.find(
        {
            "role": "donor",
            "isAvailable": True,
            "consentToContact": {"$ne": False},
            "preliminaryStatus": {"$ne": "Temporarily Deferred"},
            "coordinates": {"$exists": True},
        },
        {
            "name": 1,
            "bloodGroup": 1,
            "location": 1,
            "coordinates": 1,
            "preliminaryStatus": 1,
            "lastAvailableChangedAt": 1,
        },
    )

    matched_donors: list[SafeMatchDonor] = []
    async for donor in cursor:
        if not is_blood_compatible(payload.bloodGroup, donor.get("bloodGroup")):
            continue

        donor_coords = extract_coordinates(donor)
        if not donor_coords:
            continue
        donor_lat, donor_lng = donor_coords

        dist = haversine_distance(coords["lat"], coords["lng"], donor_lat, donor_lng)
        donor_location = (donor.get("location") or "").lower()
        is_text_match = payload.hospitalAddress.lower() in donor_location
        if dist > 50 and not is_text_match:
            continue

        if dist > 50 and is_text_match:
            dist = random.uniform(1.0, 15.0)

        score = evaluate_donor_match(mock_req, donor, dist)

        matched_donors.append(
            SafeMatchDonor(
                donorId=str(donor["_id"]),
                maskedName=_mask_name(donor.get("name")),
                bloodGroup=donor.get("bloodGroup") or payload.bloodGroup,
                approximateLocation=_approximate_location(donor.get("location")),
                distance=round(dist, 2),
                aiMatchScore=round(float(score), 2),
                preliminaryStatus=donor.get("preliminaryStatus"),
            )
        )

    matched_donors.sort(key=lambda x: x.aiMatchScore, reverse=True)

    return {
        "success": True,
        "matchedDonors": [d.model_dump() for d in matched_donors[:10]],
    }


@router.get("/my-requests")
async def get_my_requests(user: dict = Depends(get_current_user)):
    db = get_database()
    cursor = db.requests.find(
        {"requesterId": str(user["_id"])},
        {"responseAudit": 0},
    ).sort("createdAt", -1)
    requests_list = []
    async for req in cursor:
        req_id = str(req["_id"])
        req["_id"] = req_id

        # Aggregate donor response counts without exposing donor PII
        notif_cursor = db.notifications.find(
            {"requestId": req_id, "type": "emergency_request"},
            {"responseStatus": 1},
        )
        contacted = 0
        accepted = 0
        declined = 0
        pending = 0
        async for n in notif_cursor:
            contacted += 1
            st = (n.get("responseStatus") or "pending").lower()
            if st == "accepted":
                accepted += 1
            elif st == "declined":
                declined += 1
            else:
                pending += 1

        req["responseSummary"] = {
            "contacted": contacted,
            "accepted": accepted,
            "declined": declined,
            "pending": pending,
        }
        requests_list.append(req)
    return {"success": True, "requests": requests_list}


@router.get("/active")
async def get_active_requests():
    """
    Returns active (pending) blood requests for the public map/feed.
    Omits patient names and requester IDs for privacy.
    """
    db = get_database()
    cursor = (
        db.requests.find(
            {"status": "pending"},
            {
                "bloodGroup": 1,
                "unitsRequired": 1,
                "urgency": 1,
                "hospitalAddress": 1,
                "coordinates": 1,
                "status": 1,
                "createdAt": 1,
            },
        )
        .sort("createdAt", -1)
        .limit(50)
    )
    requests_list = []
    async for req in cursor:
        req["_id"] = str(req["_id"])
        requests_list.append(req)
    return {"success": True, "requests": requests_list}


@router.get("/donor-notifications")
async def get_donor_notifications(user: dict = Depends(get_current_user)):
    db = get_database()
    cursor = db.notifications.find({"userId": str(user["_id"])}).sort("createdAt", -1)
    notifs = []
    now = datetime.utcnow()
    async for notif in cursor:
        notif["_id"] = str(notif["_id"])
        data = notif.pop("data", {})
        notif.update(data)
        notif["responseStatus"] = notif.get("responseStatus") or "pending"

        # Check parent request status/expiry without exposing requester PII
        req_id = notif.get("requestId")
        if req_id and notif.get("type") == "emergency_request":
            req_doc = None
            try:
                req_doc = await db.requests.find_one(
                    {"_id": ObjectId(req_id)},
                    {"status": 1, "createdAt": 1, "expiresAt": 1},
                )
            except Exception:
                req_doc = await db.requests.find_one(
                    {"_id": req_id},
                    {"status": 1, "createdAt": 1, "expiresAt": 1},
                )
            if req_doc:
                notif["requestStatus"] = req_doc.get("status", "pending")
                created_at = req_doc.get("createdAt")
                expires_at = req_doc.get("expiresAt")
                expired_by_age = bool(
                    isinstance(created_at, datetime) and (now - created_at) > timedelta(hours=24)
                )
                expired_by_field = bool(
                    isinstance(expires_at, datetime) and now > expires_at
                )
                notif["isExpired"] = (
                    expired_by_age
                    or expired_by_field
                    or req_doc.get("status") in ("cancelled", "expired", "fulfilled", "completed")
                )
        notifs.append(notif)
    return {"success": True, "notifications": notifs}


@router.post("/respond-notification")
async def respond_notification(
    payload: NotificationResponseAction,
    user: dict = Depends(get_current_user),
):
    db = get_database()
    notif_id = payload.requestId
    new_status = "accepted" if payload.action == "accept" else "declined"
    donor_id = str(user["_id"])

    # Locate notification (and enforce ownership)
    notif = None
    try:
        notif = await db.notifications.find_one({"_id": ObjectId(notif_id)})
    except Exception:
        notif = await db.notifications.find_one({"_id": notif_id})

    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    if notif.get("userId") != donor_id:
        raise HTTPException(status_code=403, detail="Not authorized to respond to this notification")

    # Validate parent blood request exists, is active, and is not expired
    parent_req_id = notif.get("requestId")
    req_doc = None
    try:
        req_doc = await db.requests.find_one({"_id": ObjectId(parent_req_id)})
    except Exception:
        req_doc = await db.requests.find_one({"_id": parent_req_id})

    if not req_doc:
        raise HTTPException(status_code=404, detail="Associated blood request not found")

    if req_doc.get("status") in ("cancelled", "expired", "fulfilled", "completed"):
        raise HTTPException(
            status_code=400,
            detail=f"Cannot respond: blood request is {req_doc.get('status')}",
        )

    now = datetime.utcnow()
    created_at = req_doc.get("createdAt")
    expires_at = req_doc.get("expiresAt")
    if (isinstance(created_at, datetime) and (now - created_at) > timedelta(hours=24)) or (
        isinstance(expires_at, datetime) and now > expires_at
    ):
        raise HTTPException(status_code=400, detail="Cannot respond: blood request has expired")

    # Atomic update preventing duplicate/race-condition responses
    result = await db.notifications.update_one(
        {
            "_id": notif["_id"],
            "userId": donor_id,
            "responseStatus": {"$in": ["pending", "PENDING", None]},
        },
        {
            "$set": {
                "responseStatus": new_status,
                "isRead": True,
                "respondedAt": now,
                "updatedAt": now,
            }
        },
    )

    if result.matched_count == 0:
        raise HTTPException(
            status_code=409,
            detail="You have already responded to this emergency request",
        )

    # Record privacy-safe audit trail on parent request without auto-fulfilling
    await db.requests.update_one(
        {"_id": req_doc["_id"]},
        {
            "$push": {
                "responseAudit": {
                    "donorId": donor_id,
                    "action": new_status,
                    "respondedAt": now,
                }
            },
            "$set": {"updatedAt": now},
        },
    )

    # Notify requester (no donor PII)
    requester_id = req_doc.get("requesterId")
    if requester_id:
        await create_notification(
            str(requester_id),
            str(req_doc["_id"]),
            "donor_response",
            "Donor Response Update",
            f"A compatible donor has {new_status} your {req_doc.get('bloodGroup', '')} blood request.",
            data={
                "requestId": str(req_doc["_id"]),
                "bloodGroup": req_doc.get("bloodGroup"),
                "responseStatus": new_status,
            },
        )

    logger.info(
        f"Donor {donor_id} recorded response={new_status} for notification={notif_id} request={req_doc['_id']}"
    )

    return {
        "success": True,
        "responseStatus": new_status,
        "requestId": str(req_doc["_id"]),
        "message": f"Response recorded as {new_status}",
    }


@router.get("/{request_id}/shared-contacts", response_model=SharedContactsResponse)
async def get_shared_contacts(
    request_id: str,
    user: dict = Depends(get_current_user),
):
    """
    Secure two-way contact sharing endpoint.
    - Requester who owns the request sees accepted donors' name, phone, blood group, and approximate location.
    - Donor whose response is ACCEPTED sees requester's name, phone, organization, and hospital address.
    - Cancelled, expired, declined, or unrelated callers are rejected with 400/403.
    """
    db = get_database()
    caller_id = str(user["_id"])

    req_doc = None
    try:
        req_doc = await db.requests.find_one({"_id": ObjectId(request_id)})
    except Exception:
        req_doc = await db.requests.find_one({"_id": request_id})

    if not req_doc:
        raise HTTPException(status_code=404, detail="Blood request not found")

    if req_doc.get("status") in ("cancelled", "expired", "fulfilled", "completed"):
        raise HTTPException(
            status_code=403,
            detail=f"Contact sharing is closed because request is {req_doc.get('status')}",
        )

    now = datetime.utcnow()
    created_at = req_doc.get("createdAt")
    expires_at = req_doc.get("expiresAt")
    if (isinstance(created_at, datetime) and (now - created_at) > timedelta(hours=24)) or (
        isinstance(expires_at, datetime) and now > expires_at
    ):
        raise HTTPException(
            status_code=403,
            detail="Contact sharing has expired for this request",
        )

    req_id_str = str(req_doc["_id"])
    is_requester = str(req_doc.get("requesterId")) == caller_id

    if is_requester:
        accepted_cursor = db.notifications.find(
            {
                "requestId": req_id_str,
                "type": "emergency_request",
                "responseStatus": "accepted",
            },
            {"userId": 1},
        )
        accepted_donors: list[SharedDonorContact] = []
        async for notif in accepted_cursor:
            donor_uid = notif.get("userId")
            if not donor_uid:
                continue
            donor_doc = None
            try:
                donor_doc = await db.users.find_one(
                    {"_id": ObjectId(donor_uid)},
                    {"name": 1, "phone": 1, "bloodGroup": 1, "location": 1, "consentToContact": 1},
                )
            except Exception:
                donor_doc = await db.users.find_one(
                    {"_id": donor_uid},
                    {"name": 1, "phone": 1, "bloodGroup": 1, "location": 1, "consentToContact": 1},
                )
            if not donor_doc or donor_doc.get("consentToContact") is False:
                continue

            accepted_donors.append(
                SharedDonorContact(
                    donorId=str(donor_doc["_id"]),
                    name=donor_doc.get("name") or "Voluntary Donor",
                    phone=donor_doc.get("phone"),
                    bloodGroup=donor_doc.get("bloodGroup"),
                    approximateLocation=_approximate_location(donor_doc.get("location")),
                )
            )

        await db.requests.update_one(
            {"_id": req_doc["_id"]},
            {
                "$push": {
                    "contactAccessAudit": {
                        "userId": caller_id,
                        "viewerRole": "requester",
                        "accessedAt": now,
                    }
                }
            },
        )
        logger.info(f"Contact access audit: requester={caller_id} request={req_id_str} count={len(accepted_donors)}")

        return SharedContactsResponse(
            requestId=req_id_str,
            viewerRole="requester",
            acceptedDonors=accepted_donors,
        )

    # Otherwise caller must be a donor whose response for this request is ACCEPTED
    accepted_notif = await db.notifications.find_one(
        {
            "requestId": req_id_str,
            "userId": caller_id,
            "type": "emergency_request",
            "responseStatus": "accepted",
        },
        {"_id": 1},
    )
    if not accepted_notif:
        raise HTTPException(
            status_code=403,
            detail="Contact details are only shared after you accept this request",
        )

    requester_id = req_doc.get("requesterId")
    requester_doc = None
    if requester_id:
        try:
            requester_doc = await db.users.find_one(
                {"_id": ObjectId(requester_id)},
                {"name": 1, "phone": 1, "hospitalName": 1, "bloodBankName": 1},
            )
        except Exception:
            requester_doc = await db.users.find_one(
                {"_id": requester_id},
                {"name": 1, "phone": 1, "hospitalName": 1, "bloodBankName": 1},
            )

    org_name = None
    if requester_doc:
        org_name = requester_doc.get("hospitalName") or requester_doc.get("bloodBankName")

    await db.requests.update_one(
        {"_id": req_doc["_id"]},
        {
            "$push": {
                "contactAccessAudit": {
                    "userId": caller_id,
                    "viewerRole": "donor",
                    "accessedAt": now,
                }
            }
        },
    )
    logger.info(f"Contact access audit: donor={caller_id} request={req_id_str}")

    return SharedContactsResponse(
        requestId=req_id_str,
        viewerRole="donor",
        requesterContact=SharedRequesterContact(
            name=(requester_doc or {}).get("name") or "Authorized Requester",
            phone=(requester_doc or {}).get("phone"),
            organization=org_name,
            location=req_doc.get("hospitalAddress") or "Hospital Location",
        ),
    )


@router.get("/sms-simulation")
async def get_sms_logs(user: dict = Depends(get_current_user)):
    return {"success": True, "logs": []}
