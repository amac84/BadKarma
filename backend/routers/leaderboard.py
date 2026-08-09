from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import func, and_, select
from typing import Literal
from datetime import datetime, timezone

from backend.database import get_db
from backend import models
from backend.crud import users as crud_users
from backend.utils.timeframes import TIMEFRAME_REGEX, get_date_range, normalize_timeframe

router = APIRouter(
    prefix="/leaderboard",
    tags=["Leaderboard"],
    responses={404: {"description": "Not found"}},
)

HeartType = Literal["received", "given"]


@router.get("/")
async def get_leaderboard(
    timeframe: str = Query("4w", pattern=TIMEFRAME_REGEX, description="Time period for leaderboard"),
    heart_type: HeartType = Query("received", description="Type of hearts to count"),
    team: str | None = Query(default=None, max_length=100),
    department: str | None = Query(default=None, max_length=100),
    include_zero: bool = Query(default=False),
    limit: int = Query(10, ge=1, le=1000, description="Number of top users to return"),
    db: AsyncSession = Depends(get_db)
):
    """
    Get leaderboard rankings based on heart counts.
    
    - **timeframe**: 1w, 4w, QTD, YTD, or all
    - **heart_type**: received or given
    - **limit**: Number of top users to return (default 10)
    """
    try:
        timeframe = normalize_timeframe(timeframe)
        date_range = get_date_range(timeframe)

        if heart_type == "received":
            join_condition = models.User.id == models.HeartRecord.recipient_id
        else:
            join_condition = models.User.id == models.HeartRecord.giver_id

        user_filters = []
        if team:
            user_filters.append(models.User.team == team)
        if department:
            user_filters.append(models.User.department == department)

        total_eligible_query = select(func.count(models.User.id)).where(*user_filters)
        total_eligible_users = (await db.execute(total_eligible_query)).scalar() or 0

        query = select(
            models.User.id,
            models.User.name,
            models.User.email,
            models.User.team,
            models.User.role,
            func.count(models.HeartRecord.id).label("heart_count")
        ).select_from(models.User)

        if date_range:
            start_date, end_date = date_range
            join_condition = and_(
                join_condition,
                models.HeartRecord.timestamp >= start_date,
                models.HeartRecord.timestamp <= end_date,
            )

        query = query.outerjoin(models.HeartRecord, join_condition).where(*user_filters).group_by(
            models.User.id,
            models.User.name,
            models.User.email,
            models.User.team,
            models.User.role
        )
        if not include_zero:
            query = query.having(func.count(models.HeartRecord.id) > 0)
        query = query.order_by(
            func.count(models.HeartRecord.id).desc(),
            models.User.name
        ).limit(limit)

        result = await db.execute(query)
        leaderboard_data = result.all()

        leaderboard = []
        previous_count: int | None = None
        current_rank = 0
        for position, row in enumerate(leaderboard_data, 1):
            if previous_count is None or row.heart_count != previous_count:
                current_rank = position
            leaderboard.append({
                "rank": current_rank,
                "user_id": row.id,
                "name": row.name,
                "email": row.email,
                "team": row.team,
                "role": row.role,
                "heart_count": row.heart_count,
                "heart_type": heart_type,
            })
            previous_count = row.heart_count

        return {
            "timeframe": timeframe,
            "heart_type": heart_type,
            "total_users": len(leaderboard),
            "total_eligible_users": total_eligible_users,
            "displayed_users": len(leaderboard),
            "leaderboard": leaderboard,
            "generated_at": datetime.now(timezone.utc).isoformat(),
        }

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generating leaderboard: {str(e)}")


@router.get("/summary")
async def get_leaderboard_summary(
    timeframe: str = Query("4w", pattern=TIMEFRAME_REGEX, description="Time period for summary"),
    db: AsyncSession = Depends(get_db)
):
    """
    Get summary statistics for the leaderboard period.
    """
    try:
        timeframe = normalize_timeframe(timeframe)
        date_range = get_date_range(timeframe)
        date_filters = []
        if date_range:
            start_date, end_date = date_range
            date_filters = [
                models.HeartRecord.timestamp >= start_date,
                models.HeartRecord.timestamp <= end_date,
            ]

        total_hearts_query = select(func.count(models.HeartRecord.id))
        unique_givers_query = select(func.count(func.distinct(models.HeartRecord.giver_id)))
        unique_recipients_query = select(func.count(func.distinct(models.HeartRecord.recipient_id)))

        givers_subq = select(models.HeartRecord.giver_id.label("user_id"))
        recipients_subq = select(models.HeartRecord.recipient_id.label("user_id"))
        if date_filters:
            total_hearts_query = total_hearts_query.where(*date_filters)
            unique_givers_query = unique_givers_query.where(*date_filters)
            unique_recipients_query = unique_recipients_query.where(*date_filters)
            givers_subq = givers_subq.where(*date_filters)
            recipients_subq = recipients_subq.where(*date_filters)

        active_users_query = select(func.count()).select_from(
            givers_subq.union(recipients_subq).subquery()
        )

        total_hearts = (await db.execute(total_hearts_query)).scalar() or 0
        unique_givers = (await db.execute(unique_givers_query)).scalar() or 0
        unique_recipients = (await db.execute(unique_recipients_query)).scalar() or 0
        active_users = (await db.execute(active_users_query)).scalar() or 0

        value_distribution_query = select(
            models.HeartRecord.value,
            func.count(models.HeartRecord.id).label("count")
        )
        if date_filters:
            value_distribution_query = value_distribution_query.where(*date_filters)
        value_distribution_query = value_distribution_query.group_by(models.HeartRecord.value)
        value_result = await db.execute(value_distribution_query)
        value_distribution = {row.value.value: row.count for row in value_result.all()}

        return {
            "timeframe": timeframe,
            "summary": {
                "total_hearts": total_hearts,
                "unique_givers": unique_givers,
                "unique_recipients": unique_recipients,
                "active_users": active_users,
                "value_distribution": value_distribution,
            },
            "period": {
                "start_date": date_range[0].isoformat() if date_range else None,
                "end_date": date_range[1].isoformat() if date_range else None,
            },
            "generated_at": datetime.now(timezone.utc).isoformat(),
        }

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generating summary: {str(e)}")


@router.get("/user/{user_id}")
async def get_user_leaderboard_position(
    user_id: int,
    timeframe: str = Query("4w", pattern=TIMEFRAME_REGEX, description="Time period for position"),
    heart_type: HeartType = Query("received", description="Type of hearts to count"),
    db: AsyncSession = Depends(get_db)
):
    """
    Get a specific user's position in the leaderboard.
    """
    try:
        timeframe = normalize_timeframe(timeframe)
        user = await crud_users.get_user(db, user_id)
        if not user:
            raise HTTPException(status_code=404, detail="User not found")

        leaderboard_response = await get_leaderboard(
            timeframe=timeframe,
            heart_type=heart_type,
            team=None,
            department=None,
            include_zero=True,
            limit=1000,
            db=db
        )

        user_position = None
        for entry in leaderboard_response["leaderboard"]:
            if entry["user_id"] == user_id:
                user_position = entry
                break

        if not user_position:
            user_position = {
                "rank": None,
                "user_id": user_id,
                "name": user.name,
                "email": user.email,
                "team": user.team,
                "role": user.role,
                "heart_count": 0,
                "heart_type": heart_type,
            }

        return {
            "timeframe": timeframe,
            "heart_type": heart_type,
            "user_position": user_position,
            "total_users_in_leaderboard": leaderboard_response["total_users"],
            "generated_at": datetime.now(timezone.utc).isoformat(),
        }

    except HTTPException:
        raise
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error getting user position: {str(e)}")
