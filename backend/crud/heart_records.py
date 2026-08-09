from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import func
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from backend import models, schemas
from typing import List
from datetime import datetime

async def create_heart_record(db: AsyncSession, heart_record: schemas.HeartRecordCreate) -> models.HeartRecord:
    """Creates a new HeartRecord in the database."""
    db_heart_record = models.HeartRecord(**heart_record.model_dump())
    db.add(db_heart_record)
    await db.commit()
    await db.refresh(db_heart_record)
    return db_heart_record

async def get_heart_record(db: AsyncSession, heart_record_id: int) -> models.HeartRecord | None:
    """Retrieves a specific HeartRecord by its ID, including giver and recipient user details."""
    result = await db.execute(
        select(models.HeartRecord)
        .options(selectinload(models.HeartRecord.giver), selectinload(models.HeartRecord.recipient))
        .filter(models.HeartRecord.id == heart_record_id)
    )
    return result.scalars().first()

async def get_heart_records(
    db: AsyncSession, skip: int = 0, limit: int = 100, 
    user_id: int | None = None, received: bool | None = None
) -> List[models.HeartRecord]:
    """
    Retrieves a list of HeartRecords, with optional filtering by user (either giver or recipient).
    Includes giver and recipient user details.
    """
    query = select(models.HeartRecord).options(
        selectinload(models.HeartRecord.giver), 
        selectinload(models.HeartRecord.recipient)
    )
    
    if user_id is not None and received is not None:
        if received:
            query = query.filter(models.HeartRecord.recipient_id == user_id)
        else:
            query = query.filter(models.HeartRecord.giver_id == user_id)
    
    query = query.order_by(models.HeartRecord.timestamp.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    return list(result.scalars().all())

async def get_all_heart_records(db: AsyncSession, skip: int = 0, limit: int = 100) -> List[models.HeartRecord]:
    """
    Retrieves all HeartRecords, ordered by timestamp descending.
    Includes giver and recipient user details.
    """
    query = select(models.HeartRecord).options(
        selectinload(models.HeartRecord.giver),
        selectinload(models.HeartRecord.recipient)
    ).order_by(models.HeartRecord.timestamp.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    return list(result.scalars().all())


async def get_heart_records_page(
    db: AsyncSession,
    *,
    skip: int,
    limit: int,
    value: models.ValueEnum | None = None,
    giver_id: int | None = None,
    recipient_id: int | None = None,
    start_date: datetime | None = None,
    end_date: datetime | None = None,
) -> tuple[list[models.HeartRecord], int]:
    filters = []
    if value is not None:
        filters.append(models.HeartRecord.value == value)
    if giver_id is not None:
        filters.append(models.HeartRecord.giver_id == giver_id)
    if recipient_id is not None:
        filters.append(models.HeartRecord.recipient_id == recipient_id)
    if start_date is not None:
        filters.append(models.HeartRecord.timestamp >= start_date)
    if end_date is not None:
        filters.append(models.HeartRecord.timestamp <= end_date)

    total_query = select(func.count(models.HeartRecord.id)).where(*filters)
    total = (await db.execute(total_query)).scalar() or 0

    query = (
        select(models.HeartRecord)
        .options(
            selectinload(models.HeartRecord.giver),
            selectinload(models.HeartRecord.recipient),
        )
        .where(*filters)
        .order_by(models.HeartRecord.timestamp.desc(), models.HeartRecord.id.desc())
        .offset(skip)
        .limit(limit)
    )
    result = await db.execute(query)
    return list(result.scalars().all()), total

# Update and Delete for HeartRecords are not specified in PRD as essential for V1
# but can be added if needed.
# async def update_heart_record(...) -> models.HeartRecord | None:
#     ...
# async def delete_heart_record(...) -> models.HeartRecord | None:
#     ... 