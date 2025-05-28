from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from typing import Optional, Dict, List
from datetime import datetime
from backend.database import get_db
from backend.models import User
from pydantic import BaseModel, Field
import json

router = APIRouter(
    prefix="/settings",
    tags=["Settings"],
    responses={404: {"description": "Not found"}},
)

# Pydantic models for settings
class GlobalSettings(BaseModel):
    hearts_per_person_weekly_limit: Optional[int] = Field(None, description="Weekly limit of hearts per person")
    hearts_per_person_monthly_limit: Optional[int] = Field(None, description="Monthly limit of hearts per person")
    self_balanced_limit_enabled: bool = Field(False, description="Enable dynamic cap based on hearts received")
    mandatory_reason: bool = Field(True, description="Require reason for heart giving")
    timezone: str = Field("UTC", description="System timezone")

class PermissionSettings(BaseModel):
    who_can_give_hearts: str = Field("everyone", pattern="^(everyone|admins|specific_roles)$")
    who_can_edit_roles: str = Field("admins", pattern="^(admins)$")
    who_can_view_leaderboard: str = Field("everyone", pattern="^(everyone|admins)$")
    specific_roles_for_hearts: Optional[List[str]] = Field(None, description="Specific roles that can give hearts")
    security_contact: Optional[str] = Field(None, description="Security contact email")
    billing_contact: Optional[str] = Field(None, description="Billing contact email")

class NotificationSettings(BaseModel):
    mute_bot_dms: bool = Field(False, description="Mute bot direct messages")
    weekly_summary_to_moderators: bool = Field(True, description="Send weekly summary to moderators")
    post_leaderboard_to_channel: bool = Field(True, description="Post leaderboard to Teams channel")
    leaderboard_channel_id: Optional[str] = Field(None, description="Teams channel ID for leaderboard posts")

class ImportantDatesSettings(BaseModel):
    birthday_reminders: bool = Field(True, description="Enable birthday reminders")
    work_anniversary_reminders: bool = Field(True, description="Enable work anniversary reminders")
    reminder_timing: str = Field("on_day", pattern="^(on_day|1_day_before|1_week_before)$")
    hearts_on_special_occasions: bool = Field(False, description="Award hearts on birthdays/anniversaries")

class DashboardSettings(BaseModel):
    dashboard_visibility: str = Field("team-wide", pattern="^(private|public|team-wide)$")
    show_granted_hearts: bool = Field(True, description="Show granted hearts on dashboard")
    show_latest_hearts: bool = Field(True, description="Show latest hearts on dashboard")
    show_leaderboard: bool = Field(True, description="Show leaderboard on dashboard")
    default_leaderboard_interval: str = Field("4w", pattern="^(1w|4w|QTD|YTD|all)$")

class AllSettings(BaseModel):
    global_settings: GlobalSettings
    permissions: PermissionSettings
    notifications: NotificationSettings
    important_dates: ImportantDatesSettings
    dashboard: DashboardSettings

# In-memory storage for settings (in production, use database or config service)
# This is a simplified implementation for demo purposes
settings_storage: Dict[str, dict] = {
    "global": {
        "hearts_per_person_weekly_limit": None,
        "hearts_per_person_monthly_limit": None,
        "self_balanced_limit_enabled": False,
        "mandatory_reason": True,
        "timezone": "UTC"
    },
    "permissions": {
        "who_can_give_hearts": "everyone",
        "who_can_edit_roles": "admins",
        "who_can_view_leaderboard": "everyone",
        "specific_roles_for_hearts": None,
        "security_contact": None,
        "billing_contact": None
    },
    "notifications": {
        "mute_bot_dms": False,
        "weekly_summary_to_moderators": True,
        "post_leaderboard_to_channel": True,
        "leaderboard_channel_id": None
    },
    "important_dates": {
        "birthday_reminders": True,
        "work_anniversary_reminders": True,
        "reminder_timing": "on_day",
        "hearts_on_special_occasions": False
    },
    "dashboard": {
        "dashboard_visibility": "team-wide",
        "show_granted_hearts": True,
        "show_latest_hearts": True,
        "show_leaderboard": True,
        "default_leaderboard_interval": "4w"
    }
}

@router.get("/all")
async def get_all_settings():
    """Get all settings"""
    return AllSettings(
        global_settings=GlobalSettings(**settings_storage["global"]),
        permissions=PermissionSettings(**settings_storage["permissions"]),
        notifications=NotificationSettings(**settings_storage["notifications"]),
        important_dates=ImportantDatesSettings(**settings_storage["important_dates"]),
        dashboard=DashboardSettings(**settings_storage["dashboard"])
    )

@router.get("/global")
async def get_global_settings():
    """Get global settings"""
    return GlobalSettings(**settings_storage["global"])

@router.put("/global")
async def update_global_settings(settings: GlobalSettings):
    """Update global settings"""
    settings_storage["global"].update(settings.dict(exclude_unset=True))
    return {"message": "Global settings updated successfully", "settings": settings_storage["global"]}

@router.get("/permissions")
async def get_permission_settings():
    """Get permission settings"""
    return PermissionSettings(**settings_storage["permissions"])

@router.put("/permissions")
async def update_permission_settings(settings: PermissionSettings):
    """Update permission settings"""
    settings_storage["permissions"].update(settings.dict(exclude_unset=True))
    return {"message": "Permission settings updated successfully", "settings": settings_storage["permissions"]}

@router.get("/notifications")
async def get_notification_settings():
    """Get notification settings"""
    return NotificationSettings(**settings_storage["notifications"])

@router.put("/notifications")
async def update_notification_settings(settings: NotificationSettings):
    """Update notification settings"""
    settings_storage["notifications"].update(settings.dict(exclude_unset=True))
    return {"message": "Notification settings updated successfully", "settings": settings_storage["notifications"]}

@router.get("/important-dates")
async def get_important_dates_settings():
    """Get important dates settings"""
    return ImportantDatesSettings(**settings_storage["important_dates"])

@router.put("/important-dates")
async def update_important_dates_settings(settings: ImportantDatesSettings):
    """Update important dates settings"""
    settings_storage["important_dates"].update(settings.dict(exclude_unset=True))
    return {"message": "Important dates settings updated successfully", "settings": settings_storage["important_dates"]}

@router.get("/dashboard")
async def get_dashboard_settings():
    """Get dashboard settings"""
    return DashboardSettings(**settings_storage["dashboard"])

@router.put("/dashboard")
async def update_dashboard_settings(settings: DashboardSettings):
    """Update dashboard settings"""
    settings_storage["dashboard"].update(settings.dict(exclude_unset=True))
    return {"message": "Dashboard settings updated successfully", "settings": settings_storage["dashboard"]}

@router.get("/departments")
async def get_departments(db: AsyncSession = Depends(get_db)):
    """Get all unique departments"""
    query = select(User.department).distinct().where(User.department.isnot(None))
    result = await db.execute(query)
    departments = [row[0] for row in result.all()]
    return {"departments": departments}

@router.get("/teams")
async def get_teams(db: AsyncSession = Depends(get_db)):
    """Get all unique teams"""
    query = select(User.team).distinct().where(User.team.isnot(None))
    result = await db.execute(query)
    teams = [row[0] for row in result.all()]
    return {"teams": teams}

@router.get("/roles")
async def get_roles(db: AsyncSession = Depends(get_db)):
    """Get all unique roles"""
    query = select(User.role).distinct().where(User.role.isnot(None))
    result = await db.execute(query)
    roles = [row[0] for row in result.all()]
    return {"roles": roles}

@router.post("/reset-to-defaults")
async def reset_settings_to_defaults():
    """Reset all settings to defaults"""
    global settings_storage
    settings_storage = {
        "global": {
            "hearts_per_person_weekly_limit": None,
            "hearts_per_person_monthly_limit": None,
            "self_balanced_limit_enabled": False,
            "mandatory_reason": True,
            "timezone": "UTC"
        },
        "permissions": {
            "who_can_give_hearts": "everyone",
            "who_can_edit_roles": "admins",
            "who_can_view_leaderboard": "everyone",
            "specific_roles_for_hearts": None,
            "security_contact": None,
            "billing_contact": None
        },
        "notifications": {
            "mute_bot_dms": False,
            "weekly_summary_to_moderators": True,
            "post_leaderboard_to_channel": True,
            "leaderboard_channel_id": None
        },
        "important_dates": {
            "birthday_reminders": True,
            "work_anniversary_reminders": True,
            "reminder_timing": "on_day",
            "hearts_on_special_occasions": False
        },
        "dashboard": {
            "dashboard_visibility": "team-wide",
            "show_granted_hearts": True,
            "show_latest_hearts": True,
            "show_leaderboard": True,
            "default_leaderboard_interval": "4w"
        }
    }
    return {"message": "Settings reset to defaults successfully"} 