from pydantic import BaseModel, Field, EmailStr, ConfigDict, field_validator
from typing import Optional, List, Dict, Any, Literal
from datetime import datetime
import re


ALLOWED_PUBLIC_ROLES = Literal["donor", "hospital", "bloodbank"]
ALLOWED_BLOOD_GROUPS = Literal["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]


class MongoBaseModel(BaseModel):
    id: Optional[str] = Field(None, alias="_id")

    model_config = ConfigDict(
        populate_by_name=True,
        json_encoders={datetime: lambda v: v.isoformat()},
    )


class UserCreate(BaseModel):
    """Strict schema for public user registration. Rejects admin role and extra privilege fields."""
    model_config = ConfigDict(extra="forbid")

    firebaseUid: str = Field(..., min_length=6, max_length=128)
    email: EmailStr
    role: ALLOWED_PUBLIC_ROLES
    name: str = Field(..., min_length=2, max_length=120)
    phone: str
    location: str = Field(..., min_length=2, max_length=200)
    coordinates: Optional[Dict[str, float]] = None

    bloodGroup: Optional[ALLOWED_BLOOD_GROUPS] = None
    isAvailable: Optional[bool] = True

    hospitalName: Optional[str] = Field(None, max_length=160)
    registrationNumber: Optional[str] = Field(None, max_length=80)
    emergencyContactPerson: Optional[str] = Field(None, max_length=120)
    department: Optional[str] = Field(None, max_length=120)

    bloodBankName: Optional[str] = Field(None, max_length=160)
    licenseNumber: Optional[str] = Field(None, max_length=80)
    operatingHours: Optional[str] = Field(None, max_length=80)
    availableUnits: Optional[Dict[str, int]] = None

    dob: Optional[str] = Field(None, max_length=32)
    gender: Optional[Literal["Male", "Female", "Other"]] = None
    weight: Optional[float] = Field(None, ge=30, le=200)
    hemoglobin: Optional[float] = Field(None, ge=5, le=22)
    currentHealthCondition: Optional[str] = Field(None, max_length=60)
    majorMedicalConditions: Optional[List[str]] = None
    currentMedications: Optional[str] = Field(None, max_length=200)
    recentIllnessOrSurgery: Optional[bool] = None
    recentTattooOrPiercing: Optional[bool] = None
    pregnancyStatus: Optional[str] = Field(None, max_length=60)
    donationType: Optional[str] = Field(None, max_length=60)
    lastDonationDate: Optional[str] = Field(None, max_length=32)

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        cleaned = v.strip()
        if not re.match(r"^[6-9]\d{9}$", cleaned):
            raise ValueError("Phone must be a valid 10-digit Indian mobile number")
        return cleaned


class UserProfileUpdate(BaseModel):
    """Explicit allowlist of user-editable profile fields. Prevents role/privilege mass assignment."""
    model_config = ConfigDict(extra="forbid")

    name: Optional[str] = Field(None, min_length=2, max_length=120)
    phone: Optional[str] = None
    bloodGroup: Optional[ALLOWED_BLOOD_GROUPS] = None
    location: Optional[str] = Field(None, min_length=2, max_length=200)
    dob: Optional[str] = Field(None, max_length=32)
    gender: Optional[Literal["Male", "Female", "Other"]] = None
    weight: Optional[float] = Field(None, ge=30, le=200)
    hemoglobin: Optional[float] = Field(None, ge=5, le=22)
    hospitalName: Optional[str] = Field(None, max_length=160)
    emergencyContactPerson: Optional[str] = Field(None, max_length=120)
    department: Optional[str] = Field(None, max_length=120)
    bloodBankName: Optional[str] = Field(None, max_length=160)
    operatingHours: Optional[str] = Field(None, max_length=80)
    isPublicOnMap: Optional[bool] = None
    consentToContact: Optional[bool] = None

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        cleaned = v.strip()
        if not re.match(r"^[6-9]\d{9}$", cleaned):
            raise ValueError("Phone must be a valid 10-digit Indian mobile number")
        return cleaned


class RoleUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    role: Literal["donor", "hospital", "bloodbank", "admin"]


class BloodRequestCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    patientName: str = Field(..., min_length=2, max_length=120)
    bloodGroup: ALLOWED_BLOOD_GROUPS
    unitsRequired: int = Field(..., ge=1, le=20)
    hospitalAddress: str = Field(..., min_length=3, max_length=240)
    urgency: Literal["Critical", "Urgent", "Normal", "Immediate"]


class SafeMatchDonor(BaseModel):
    """Privacy-preserving donor match response schema (zero PII or medical fields)."""
    donorId: str
    maskedName: str
    bloodGroup: str
    approximateLocation: str
    distance: float
    aiMatchScore: float
    preliminaryStatus: Optional[str] = None


class NotificationResponseAction(BaseModel):
    """Validated payload for donor accepting or declining an emergency request notification."""
    model_config = ConfigDict(extra="forbid")
    requestId: str = Field(..., min_length=1, max_length=128)
    action: Literal["accept", "decline"]
    consentToShareContact: Optional[bool] = True


class SharedDonorContact(BaseModel):
    donorId: str
    name: str
    phone: Optional[str] = None
    bloodGroup: Optional[str] = None
    approximateLocation: str


class SharedRequesterContact(BaseModel):
    name: str
    phone: Optional[str] = None
    organization: Optional[str] = None
    location: str


class SharedContactsResponse(BaseModel):
    success: bool = True
    requestId: str
    viewerRole: Literal["requester", "donor"]
    acceptedDonors: List[SharedDonorContact] = []
    requesterContact: Optional[SharedRequesterContact] = None
