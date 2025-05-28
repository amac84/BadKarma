from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, case
from typing import Optional, List, Dict
from datetime import datetime, timedelta, date, timezone
from backend.database import get_db
from backend.models import User, HeartRecord, ValueEnum
from backend.crud.users import get_users
from backend.crud.heart_records import get_heart_records
from backend.schemas import UserBase
import csv
import io
from fastapi.responses import StreamingResponse

router = APIRouter(
    prefix="/reports",
    tags=["Reports"],
    responses={404: {"description": "Not found"}},
)

@router.get("/engagement")
async def get_engagement_metrics(
    timeframe: str = Query("4w", pattern="^(1w|4w|QTD|YTD|all)$"),
    db: AsyncSession = Depends(get_db)
):
    """Get engagement overview metrics"""
    
    # Calculate date range
    end_date = datetime.now(timezone.utc)
    if timeframe == "1w":
        start_date = end_date - timedelta(weeks=1)
    elif timeframe == "4w":
        start_date = end_date - timedelta(weeks=4)
    elif timeframe == "QTD":
        current_quarter = (end_date.month - 1) // 3
        start_date = datetime(end_date.year, current_quarter * 3 + 1, 1, tzinfo=timezone.utc)
    elif timeframe == "YTD":
        start_date = datetime(end_date.year, 1, 1, tzinfo=timezone.utc)
    else:  # all
        start_date = datetime(2000, 1, 1, tzinfo=timezone.utc)
    
    # Get active users count (users who gave or received hearts)
    active_givers_query = select(HeartRecord.giver_id).distinct()
    active_receivers_query = select(HeartRecord.recipient_id).distinct()
    
    if timeframe != "all":
        active_givers_query = active_givers_query.where(HeartRecord.timestamp >= start_date)
        active_receivers_query = active_receivers_query.where(HeartRecord.timestamp >= start_date)
    
    active_givers = await db.execute(active_givers_query)
    active_receivers = await db.execute(active_receivers_query)
    
    active_user_ids = set()
    active_user_ids.update([row[0] for row in active_givers])
    active_user_ids.update([row[0] for row in active_receivers])
    
    # Get total hearts granted
    total_hearts_query = select(func.count(HeartRecord.id))
    if timeframe != "all":
        total_hearts_query = total_hearts_query.where(HeartRecord.timestamp >= start_date)
    
    total_hearts_result = await db.execute(total_hearts_query)
    total_hearts = total_hearts_result.scalar() or 0
    
    # Get total users
    total_users_result = await db.execute(select(func.count(User.id)))
    total_users = total_users_result.scalar() or 0
    
    return {
        "active_users": len(active_user_ids),
        "total_users": total_users,
        "total_hearts_granted": total_hearts,
        "engagement_rate": round((len(active_user_ids) / total_users * 100) if total_users > 0 else 0, 1),
        "timeframe": timeframe,
        "start_date": start_date.isoformat(),
        "end_date": end_date.isoformat()
    }

@router.get("/time-series")
async def get_time_series_activity(
    timeframe: str = Query("4w", pattern="^(1w|4w|QTD|YTD|all)$"),
    interval: str = Query("day", pattern="^(day|week|month)$"),
    db: AsyncSession = Depends(get_db)
):
    """Get time series activity data"""
    
    # Calculate date range
    end_date = datetime.now(timezone.utc)
    if timeframe == "1w":
        start_date = end_date - timedelta(weeks=1)
    elif timeframe == "4w":
        start_date = end_date - timedelta(weeks=4)
    elif timeframe == "QTD":
        current_quarter = (end_date.month - 1) // 3
        start_date = datetime(end_date.year, current_quarter * 3 + 1, 1, tzinfo=timezone.utc)
    elif timeframe == "YTD":
        start_date = datetime(end_date.year, 1, 1, tzinfo=timezone.utc)
    else:  # all
        start_date = datetime(2020, 1, 1, tzinfo=timezone.utc)
    
    # Query hearts with timestamp grouping
    query = select(
        HeartRecord.timestamp,
        HeartRecord.id
    ).where(HeartRecord.timestamp >= start_date).order_by(HeartRecord.timestamp)
    
    results = await db.execute(query)
    hearts = results.all()
    
    # Group by interval
    activity_data = {}
    for heart in hearts:
        timestamp = heart[0]
        
        if interval == "day":
            key = timestamp.date().isoformat()
        elif interval == "week":
            # Get the Monday of the week
            week_start = timestamp.date() - timedelta(days=timestamp.weekday())
            key = week_start.isoformat()
        else:  # month
            key = f"{timestamp.year}-{timestamp.month:02d}"
        
        if key not in activity_data:
            activity_data[key] = 0
        activity_data[key] += 1
    
    # Convert to list format
    time_series = [
        {"date": date_key, "hearts": count}
        for date_key, count in sorted(activity_data.items())
    ]
    
    return {
        "time_series": time_series,
        "interval": interval,
        "timeframe": timeframe,
        "start_date": start_date.isoformat(),
        "end_date": end_date.isoformat()
    }

@router.get("/value-distribution")
async def get_value_distribution(
    timeframe: str = Query("4w", pattern="^(1w|4w|QTD|YTD|all)$"),
    db: AsyncSession = Depends(get_db)
):
    """Get distribution of hearts by value"""
    
    # Calculate date range
    end_date = datetime.now(timezone.utc)
    if timeframe == "1w":
        start_date = end_date - timedelta(weeks=1)
    elif timeframe == "4w":
        start_date = end_date - timedelta(weeks=4)
    elif timeframe == "QTD":
        current_quarter = (end_date.month - 1) // 3
        start_date = datetime(end_date.year, current_quarter * 3 + 1, 1, tzinfo=timezone.utc)
    elif timeframe == "YTD":
        start_date = datetime(end_date.year, 1, 1, tzinfo=timezone.utc)
    else:  # all
        start_date = datetime(2000, 1, 1, tzinfo=timezone.utc)
    
    # Query value counts
    query = select(
        HeartRecord.value,
        func.count(HeartRecord.id).label("count")
    )
    
    if timeframe != "all":
        query = query.where(HeartRecord.timestamp >= start_date)
    
    query = query.group_by(HeartRecord.value)
    
    results = await db.execute(query)
    value_counts = results.all()
    
    # Convert to dictionary
    distribution = {
        value.value: 0 for value in ValueEnum
    }
    
    total = 0
    for value, count in value_counts:
        if value:
            distribution[value.value] = count
            total += count
    
    # Calculate percentages
    distribution_with_percentage = [
        {
            "value": value,
            "count": count,
            "percentage": round((count / total * 100) if total > 0 else 0, 1)
        }
        for value, count in distribution.items()
    ]
    
    return {
        "distribution": distribution_with_percentage,
        "total": total,
        "timeframe": timeframe,
        "start_date": start_date.isoformat(),
        "end_date": end_date.isoformat()
    }

@router.get("/team-profiles")
async def get_team_profiles(
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db)
):
    """Get team member profiles with heart statistics"""
    
    # Get all users
    users = await get_users(db, skip=skip, limit=limit)
    
    # Get heart statistics for each user
    profiles = []
    for user in users:
        # Count hearts received
        received_query = select(func.count(HeartRecord.id)).where(
            HeartRecord.recipient_id == user.id
        )
        received_result = await db.execute(received_query)
        received_count = received_result.scalar() or 0
        
        # Count hearts given
        given_query = select(func.count(HeartRecord.id)).where(
            HeartRecord.giver_id == user.id
        )
        given_result = await db.execute(given_query)
        given_count = given_result.scalar() or 0
        
        # Get last activity
        last_activity_query = select(HeartRecord.timestamp).where(
            (HeartRecord.giver_id == user.id) | (HeartRecord.recipient_id == user.id)
        ).order_by(HeartRecord.timestamp.desc()).limit(1)
        
        last_activity_result = await db.execute(last_activity_query)
        last_activity = last_activity_result.scalar()
        
        profiles.append({
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "team": user.team,
            "department": user.department,
            "role": user.role,
            "birthday": user.birthday.isoformat() if user.birthday else None,
            "hearts_received": received_count,
            "hearts_given": given_count,
            "last_activity": last_activity.isoformat() if last_activity else None,
            "presence": "active" if last_activity and (datetime.now(timezone.utc) - last_activity).days < 30 else "inactive"
        })
    
    return {
        "profiles": profiles,
        "total": len(profiles),
        "skip": skip,
        "limit": limit
    }

@router.get("/team-profiles/export")
async def export_team_profiles(db: AsyncSession = Depends(get_db)):
    """Export team profiles as CSV"""
    
    # Get all team profiles
    profiles_data = await get_team_profiles(skip=0, limit=10000, db=db)
    profiles = profiles_data["profiles"]
    
    # Create CSV
    output = io.StringIO()
    writer = csv.DictWriter(
        output,
        fieldnames=[
            "name", "email", "team", "department", "role", "birthday",
            "hearts_received", "hearts_given", "last_activity", "presence"
        ]
    )
    writer.writeheader()
    
    for profile in profiles:
        writer.writerow({
            "name": profile["name"],
            "email": profile["email"],
            "team": profile["team"] or "",
            "department": profile["department"] or "",
            "role": profile["role"] or "",
            "birthday": profile["birthday"] or "",
            "hearts_received": profile["hearts_received"],
            "hearts_given": profile["hearts_given"],
            "last_activity": profile["last_activity"] or "",
            "presence": profile["presence"]
        })
    
    output.seek(0)
    
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode()),
        media_type="text/csv",
        headers={
            "Content-Disposition": f"attachment; filename=team_profiles_{date.today().isoformat()}.csv"
        }
    ) 