from pydantic import BaseModel, EmailStr, ConfigDict, field_validator
from typing import Optional, List
from datetime import datetime

# Import the Enum for use in HeartRecord schemas
from backend.models import ValueEnum

# Forward declaration for circular dependencies between User and HeartRecord
class HeartRecord(BaseModel): # Basic forward declaration
    pass 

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
    hearts_given: List[HeartRecord] = [] 
    hearts_received: List[HeartRecord] = []

    model_config = ConfigDict(from_attributes=True)

class User(UserInDBBase): # User response model
    pass

# HeartRecord Schemas
class HeartRecordBase(BaseModel):
    recipient_id: int
    reason: Optional[str] = None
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

class HeartRecordCreate(HeartRecordBase):
    giver_id: int # Giver ID will likely come from authenticated user context in the future

# Full HeartRecord schema definition
class HeartRecord(HeartRecordBase): # This overwrites the forward declaration
    id: int
    giver_id: int
    timestamp: datetime
    # To include full User objects for giver/recipient, we'd need another forward ref for User
    # For now, IDs are in HeartRecordBase and HeartRecordCreate. Full user objects can be a later enhancement.
    # giver: Optional[User] = None # Example if we wanted to nest User here
    # recipient: Optional[User] = None # Example if we wanted to nest User here

    model_config = ConfigDict(from_attributes=True)

# Update User's List types to use the now fully defined HeartRecord
UserInDBBase.model_fields['hearts_given'].rebuild_annotation()
UserInDBBase.model_fields['hearts_received'].rebuild_annotation()

# Value Schemas are no longer needed as Values are a fixed Enum. 