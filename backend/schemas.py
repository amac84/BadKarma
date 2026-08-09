from __future__ import annotations

from pydantic import BaseModel, EmailStr, ConfigDict, Field, field_validator
from typing import Optional
from datetime import datetime

# Import the Enum for use in HeartRecord schemas
from backend.models import ValueEnum

# User Schemas
class UserBase(BaseModel):
    email: EmailStr
    name: str
    team: Optional[str] = None
    birthday: Optional[datetime] = None
    role: Optional[str] = None
    department: Optional[str] = None

class UserCreate(UserBase):
    pass

class UserUpdate(UserBase):
    # All fields are optional for updates
    email: Optional[EmailStr] = None
    name: Optional[str] = None
    # team, birthday, role, department already optional in UserBase

class UserSimple(UserBase): # For simpler response, e.g., after creation
    id: int
    model_config = ConfigDict(from_attributes=True)

class UserInDBBase(UserBase):
    id: int
    hearts_given: list["HeartRecord"] = Field(default_factory=list)
    hearts_received: list["HeartRecord"] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)

class User(UserInDBBase): # User response model
    pass

# HeartRecord Schemas
class HeartRecordBase(BaseModel):
    recipient_id: int = Field(gt=0)
    reason: Optional[str] = Field(default=None, max_length=500)
    value: ValueEnum # Use the Enum directly

    @field_validator("value", mode="before")
    @classmethod
    def case_insensitive_value(cls, v) -> ValueEnum:
        # If it's already a ValueEnum, return it as-is
        if isinstance(v, ValueEnum):
            return v
        # If it's a string, try to match it case-insensitively
        if isinstance(v, str):
            for member in ValueEnum:
                if member.value.lower() == v.lower():
                    return member
        raise ValueError(f"Invalid value: '{v}'. Must be one of {', '.join([e.value for e in ValueEnum])}")

    @field_validator("reason", mode="before")
    @classmethod
    def normalize_reason(cls, value: object) -> object:
        if isinstance(value, str):
            cleaned = value.strip()
            return cleaned or None
        return value

class HeartRecordCreate(HeartRecordBase):
    giver_id: int = Field(gt=0)

# Full HeartRecord schema definition
class HeartRecord(HeartRecordBase):
    id: int
    giver_id: int
    timestamp: datetime

    model_config = ConfigDict(from_attributes=True)


class HeartRecordFeed(HeartRecord):
    giver_name: str
    recipient_name: str


class HeartRecordPage(BaseModel):
    items: list[HeartRecordFeed]
    total: int
    skip: int
    limit: int
    has_more: bool


UserInDBBase.model_rebuild()
User.model_rebuild() 