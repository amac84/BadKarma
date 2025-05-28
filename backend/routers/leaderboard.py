from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import func, and_, or_
from sqlalchemy.future import select
from typing import List, Optional, Literal
from datetime import datetime, timedelta
import calendar

from backend.database import get_db
from backend import models
from backend.crud import users as crud_users

router = APIRouter(
    prefix="/leaderboard",
    tags=["Leaderboard"],
    responses={404: {"description": "Not found"}},
)

TimeframeType = Literal["1w", "4w", "QTD", "YTD", "all"]
HeartType = Literal["received", "given"]

def get_date_range(timeframe: TimeframeType) -> Optional[tuple[datetime, datetime]]:
    """Calculate start and end dates for the given timeframe."""
    now = datetime.utcnow()
    
    if timeframe == "all":
        return None  # No date filtering
    elif timeframe == "1w":
        start_date = now - timedelta(weeks=1)
    elif timeframe == "4w":
        start_date = now - timedelta(weeks=4)
    elif timeframe == "QTD":
        # Quarter to date
        current_quarter = (now.month - 1) // 3 + 1
        quarter_start_month = (current_quarter - 1) * 3 + 1
        start_date = datetime(now.year, quarter_start_month, 1)
    elif timeframe == "YTD":
        # Year to date
        start_date = datetime(now.year, 1, 1)
    else:
        raise ValueError(f"Invalid timeframe: {timeframe}")
    
    return start_date, now

@router.get("/")
async def get_leaderboard(
    timeframe: TimeframeType = Query("4w", description="Time period for leaderboard"),
    heart_type: HeartType = Query("received", description="Type of hearts to count"),
    limit: int = Query(10, description="Number of top users to return"),
    db: AsyncSession = Depends(get_db)
):
    """
    Get leaderboard rankings based on heart counts.
    
    - **timeframe**: 1w, 4w, QTD, YTD, or all
    - **heart_type**: received or given
    - **limit**: Number of top users to return (default 10)
    """
    try:
        # Get date range for filtering
        date_range = get_date_range(timeframe)
        
        # Build the query based on heart type
        if heart_type == "received":
            # Count hearts received by each user
            query = select(
                models.User.id,
                models.User.name,
                models.User.email,
                models.User.team,
                models.User.role,
                func.count(models.HeartRecord.id).label("heart_count")
            ).select_from(
                models.User
            ).outerjoin(
                models.HeartRecord, models.User.id == models.HeartRecord.recipient_id
            )
        else:  # given
            # Count hearts given by each user
            query = select(
                models.User.id,
                models.User.name,
                models.User.email,
                models.User.team,
                models.User.role,
                func.count(models.HeartRecord.id).label("heart_count")
            ).select_from(
                models.User
            ).outerjoin(
                models.HeartRecord, models.User.id == models.HeartRecord.giver_id
            )
        
        # Add date filtering if specified
        if date_range:
            start_date, end_date = date_range
            query = query.where(
                or_(
                    models.HeartRecord.timestamp.is_(None),  # Include users with no hearts
                    and_(
                        models.HeartRecord.timestamp >= start_date,
                        models.HeartRecord.timestamp <= end_date
                    )
                )
            )
        
        # Group by user and order by heart count
        query = query.group_by(
            models.User.id,
            models.User.name,
            models.User.email,
            models.User.team,
            models.User.role
        ).order_by(
            func.count(models.HeartRecord.id).desc(),
            models.User.name  # Secondary sort by name for ties
        ).limit(limit)
        
        # Execute query
        result = await db.execute(query)
        leaderboard_data = result.all()
        
        # Format response
        leaderboard = []
        for rank, row in enumerate(leaderboard_data, 1):
            leaderboard.append({
                "rank": rank,
                "user_id": row.id,
                "name": row.name,
                "email": row.email,
                "team": row.team,
                "role": row.role,
                "heart_count": row.heart_count,
                "heart_type": heart_type
            })
        
        return {
            "timeframe": timeframe,
            "heart_type": heart_type,
            "total_users": len(leaderboard),
            "leaderboard": leaderboard,
            "generated_at": datetime.utcnow().isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generating leaderboard: {str(e)}")

@router.get("/summary")
async def get_leaderboard_summary(
    timeframe: TimeframeType = Query("4w", description="Time period for summary"),
    db: AsyncSession = Depends(get_db)
):
    """
    Get summary statistics for the leaderboard period.
    """
    try:
        date_range = get_date_range(timeframe)
        
        # Base query for heart records
        heart_query = select(models.HeartRecord)
        
        # Add date filtering if specified
        if date_range:
            start_date, end_date = date_range
            heart_query = heart_query.where(
                and_(
                    models.HeartRecord.timestamp >= start_date,
                    models.HeartRecord.timestamp <= end_date
                )
            )
        
        # Get total hearts
        total_hearts_result = await db.execute(
            select(func.count(models.HeartRecord.id)).select_from(heart_query.subquery())
        )
        total_hearts = total_hearts_result.scalar()
        
        # Get unique givers and recipients
        unique_givers_result = await db.execute(
            select(func.count(func.distinct(models.HeartRecord.giver_id))).select_from(heart_query.subquery())
        )
        unique_givers = unique_givers_result.scalar()
        
        unique_recipients_result = await db.execute(
            select(func.count(func.distinct(models.HeartRecord.recipient_id))).select_from(heart_query.subquery())
        )
        unique_recipients = unique_recipients_result.scalar()
        
        # Get value distribution
        value_distribution_query = select(
            models.HeartRecord.value,
            func.count(models.HeartRecord.id).label("count")
        )
        
        if date_range:
            start_date, end_date = date_range
            value_distribution_query = value_distribution_query.where(
                and_(
                    models.HeartRecord.timestamp >= start_date,
                    models.HeartRecord.timestamp <= end_date
                )
            )
        
        value_distribution_query = value_distribution_query.group_by(models.HeartRecord.value)
        value_result = await db.execute(value_distribution_query)
        value_distribution = {row.value.value: row.count for row in value_result.all()}
        
        return {
            "timeframe": timeframe,
            "summary": {
                "total_hearts": total_hearts,
                "unique_givers": unique_givers,
                "unique_recipients": unique_recipients,
                "active_users": max(unique_givers, unique_recipients),
                "value_distribution": value_distribution
            },
            "period": {
                "start_date": date_range[0].isoformat() if date_range else None,
                "end_date": date_range[1].isoformat() if date_range else None
            },
            "generated_at": datetime.utcnow().isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generating summary: {str(e)}")

@router.get("/user/{user_id}")
async def get_user_leaderboard_position(
    user_id: int,
    timeframe: TimeframeType = Query("4w", description="Time period for position"),
    heart_type: HeartType = Query("received", description="Type of hearts to count"),
    db: AsyncSession = Depends(get_db)
):
    """
    Get a specific user's position in the leaderboard.
    """
    try:
        # Verify user exists
        user = await crud_users.get_user(db, user_id)
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Get the full leaderboard (we could optimize this later)
        leaderboard_response = await get_leaderboard(
            timeframe=timeframe,
            heart_type=heart_type,
            limit=1000,  # Large limit to get all users
            db=db
        )
        
        # Find user's position
        user_position = None
        for entry in leaderboard_response["leaderboard"]:
            if entry["user_id"] == user_id:
                user_position = entry
                break
        
        if not user_position:
            # User not in leaderboard (no hearts in this period)
            user_position = {
                "rank": None,
                "user_id": user_id,
                "name": user.name,
                "email": user.email,
                "team": user.team,
                "role": user.role,
                "heart_count": 0,
                "heart_type": heart_type
            }
        
        return {
            "timeframe": timeframe,
            "heart_type": heart_type,
            "user_position": user_position,
            "total_users_in_leaderboard": leaderboard_response["total_users"],
            "generated_at": datetime.utcnow().isoformat()
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error getting user position: {str(e)}") 