from datetime import date, datetime, timedelta, timezone
import csv
import io

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import func, or_, select

from backend.database import get_db
from backend.models import User, HeartRecord, ValueEnum
from backend.utils.timeframes import TIMEFRAME_REGEX, get_date_range, normalize_timeframe

router = APIRouter(
    prefix="/reports",
    tags=["Reports"],
    responses={404: {"description": "Not found"}},
)

@router.get("/engagement")
async def get_engagement_metrics(
    timeframe: str = Query("4w", pattern=TIMEFRAME_REGEX),
    db: AsyncSession = Depends(get_db)
):
    """Get engagement overview metrics"""
    timeframe = normalize_timeframe(timeframe)
    now = datetime.now(timezone.utc)
    date_range = get_date_range(timeframe, now=now)
    start_date_for_response = date_range[0] if date_range else datetime(2000, 1, 1, tzinfo=timezone.utc)
    
    # Get active users count (users who gave or received hearts)
    active_givers_query = select(HeartRecord.giver_id).distinct()
    active_receivers_query = select(HeartRecord.recipient_id).distinct()
    
    if date_range:
        start_date, end_date = date_range
        active_givers_query = active_givers_query.where(
            HeartRecord.timestamp >= start_date,
            HeartRecord.timestamp <= end_date,
        )
        active_receivers_query = active_receivers_query.where(
            HeartRecord.timestamp >= start_date,
            HeartRecord.timestamp <= end_date,
        )
    
    active_givers = await db.execute(active_givers_query)
    active_receivers = await db.execute(active_receivers_query)
    
    active_user_ids = set()
    active_user_ids.update([row[0] for row in active_givers])
    active_user_ids.update([row[0] for row in active_receivers])
    
    # Get total hearts granted
    total_hearts_query = select(func.count(HeartRecord.id))
    if date_range:
        start_date, end_date = date_range
        total_hearts_query = total_hearts_query.where(
            HeartRecord.timestamp >= start_date,
            HeartRecord.timestamp <= end_date,
        )
    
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
        "start_date": start_date_for_response.isoformat(),
        "end_date": now.isoformat()
    }

@router.get("/time-series")
async def get_time_series_activity(
    timeframe: str = Query("4w", pattern=TIMEFRAME_REGEX),
    interval: str = Query("day", pattern="^(day|week|month)$"),
    db: AsyncSession = Depends(get_db)
):
    """Get time series activity data"""
    timeframe = normalize_timeframe(timeframe)
    now = datetime.now(timezone.utc)
    date_range = get_date_range(timeframe, now=now)
    start_date_for_response = date_range[0] if date_range else datetime(2020, 1, 1, tzinfo=timezone.utc)

    query = select(
        HeartRecord.timestamp,
        HeartRecord.id
    ).order_by(HeartRecord.timestamp)
    if date_range:
        start_date, end_date = date_range
        query = query.where(
            HeartRecord.timestamp >= start_date,
            HeartRecord.timestamp <= end_date,
        )
    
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
        "start_date": start_date_for_response.isoformat(),
        "end_date": now.isoformat()
    }

@router.get("/value-distribution")
async def get_value_distribution(
    timeframe: str = Query("4w", pattern=TIMEFRAME_REGEX),
    db: AsyncSession = Depends(get_db)
):
    """Get distribution of hearts by value"""
    timeframe = normalize_timeframe(timeframe)
    now = datetime.now(timezone.utc)
    date_range = get_date_range(timeframe, now=now)
    start_date_for_response = date_range[0] if date_range else datetime(2000, 1, 1, tzinfo=timezone.utc)
    
    # Query value counts
    query = select(
        HeartRecord.value,
        func.count(HeartRecord.id).label("count")
    )
    
    if date_range:
        start_date, end_date = date_range
        query = query.where(
            HeartRecord.timestamp >= start_date,
            HeartRecord.timestamp <= end_date,
        )
    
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
        "start_date": start_date_for_response.isoformat(),
        "end_date": now.isoformat()
    }

async def _query_team_profiles(
    db: AsyncSession,
    *,
    search: str | None,
    team: str | None,
    department: str | None,
    presence: str | None,
    sort_by: str,
    sort_direction: str,
    skip: int,
    limit: int,
):
    received = (
        select(
            HeartRecord.recipient_id.label("user_id"),
            func.count(HeartRecord.id).label("hearts_received"),
            func.max(HeartRecord.timestamp).label("last_received"),
        )
        .group_by(HeartRecord.recipient_id)
        .subquery()
    )
    given = (
        select(
            HeartRecord.giver_id.label("user_id"),
            func.count(HeartRecord.id).label("hearts_given"),
            func.max(HeartRecord.timestamp).label("last_given"),
        )
        .group_by(HeartRecord.giver_id)
        .subquery()
    )
    last_activity = func.greatest(received.c.last_received, given.c.last_given).label(
        "last_activity"
    )
    profile_rows = (
        select(
            User.id,
            User.name,
            User.email,
            User.team,
            User.department,
            User.role,
            User.birthday,
            func.coalesce(received.c.hearts_received, 0).label("hearts_received"),
            func.coalesce(given.c.hearts_given, 0).label("hearts_given"),
            last_activity,
        )
        .outerjoin(received, received.c.user_id == User.id)
        .outerjoin(given, given.c.user_id == User.id)
        .subquery()
    )

    filters = []
    if search:
        term = f"%{search.strip()}%"
        filters.append(or_(profile_rows.c.name.ilike(term), profile_rows.c.email.ilike(term)))
    if team:
        filters.append(profile_rows.c.team == team)
    if department:
        filters.append(profile_rows.c.department == department)

    active_cutoff = datetime.now(timezone.utc) - timedelta(days=30)
    if presence == "active":
        filters.append(profile_rows.c.last_activity >= active_cutoff)
    elif presence == "inactive":
        filters.append(
            or_(
                profile_rows.c.last_activity.is_(None),
                profile_rows.c.last_activity < active_cutoff,
            )
        )

    filtered = select(profile_rows).where(*filters).subquery()
    total = (await db.execute(select(func.count()).select_from(filtered))).scalar() or 0

    sort_columns = {
        "name": filtered.c.name,
        "hearts_received": filtered.c.hearts_received,
        "hearts_given": filtered.c.hearts_given,
        "last_activity": filtered.c.last_activity,
    }
    sort_column = sort_columns[sort_by]
    order = sort_column.desc().nullslast() if sort_direction == "desc" else sort_column.asc().nullsfirst()
    result = await db.execute(
        select(filtered).order_by(order, filtered.c.name.asc()).offset(skip).limit(limit)
    )

    profiles = []
    for row in result.mappings():
        last_seen = row["last_activity"]
        profiles.append(
            {
                "id": row["id"],
                "name": row["name"],
                "email": row["email"],
                "team": row["team"],
                "department": row["department"],
                "role": row["role"],
                "birthday": row["birthday"].isoformat() if row["birthday"] else None,
                "hearts_received": row["hearts_received"],
                "hearts_given": row["hearts_given"],
                "last_activity": last_seen.isoformat() if last_seen else None,
                "presence": "active"
                if last_seen and (
                    last_seen.replace(tzinfo=timezone.utc)
                    if last_seen.tzinfo is None
                    else last_seen
                ) >= active_cutoff
                else "inactive",
            }
        )
    return {"profiles": profiles, "total": total, "skip": skip, "limit": limit}


@router.get("/team-profiles")
async def get_team_profiles(
    search: str | None = Query(default=None, max_length=100),
    team: str | None = Query(default=None, max_length=100),
    department: str | None = Query(default=None, max_length=100),
    presence: str | None = Query(default=None, pattern="^(active|inactive)$"),
    sort_by: str = Query(
        default="name",
        pattern="^(name|hearts_received|hearts_given|last_activity)$",
    ),
    sort_direction: str = Query(default="asc", pattern="^(asc|desc)$"),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=25, ge=1, le=1000),
    db: AsyncSession = Depends(get_db),
):
    """Get filtered team profiles and statistics using one aggregate query."""
    return await _query_team_profiles(
        db,
        search=search,
        team=team,
        department=department,
        presence=presence,
        sort_by=sort_by,
        sort_direction=sort_direction,
        skip=skip,
        limit=limit,
    )

@router.get("/team-profiles/export")
async def export_team_profiles(
    search: str | None = Query(default=None, max_length=100),
    team: str | None = Query(default=None, max_length=100),
    department: str | None = Query(default=None, max_length=100),
    presence: str | None = Query(default=None, pattern="^(active|inactive)$"),
    sort_by: str = Query(
        default="name",
        pattern="^(name|hearts_received|hearts_given|last_activity)$",
    ),
    sort_direction: str = Query(default="asc", pattern="^(asc|desc)$"),
    db: AsyncSession = Depends(get_db),
):
    """Export team profiles as CSV"""
    
    # Get all team profiles
    profiles_data = await _query_team_profiles(
        db,
        search=search,
        team=team,
        department=department,
        presence=presence,
        sort_by=sort_by,
        sort_direction=sort_direction,
        skip=0,
        limit=10000,
    )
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