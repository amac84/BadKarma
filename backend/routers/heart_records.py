from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List

from backend import models, schemas
from backend.crud import heart_records as crud_heart_records
from backend.crud import users as crud_users
from backend.database import get_db
from backend.routers import settings as settings_router
from backend.utils.timeframes import TIMEFRAME_REGEX, get_date_range, normalize_timeframe

router = APIRouter(
    prefix="/hearts",
    tags=["Hearts"],
    responses={404: {"description": "Not found"}},
)

@router.post("/", response_model=schemas.HeartRecord, status_code=status.HTTP_201_CREATED)
async def create_new_heart_record(heart_record: schemas.HeartRecordCreate, db: AsyncSession = Depends(get_db)):
    if settings_router.settings_storage["global"]["mandatory_reason"] and not heart_record.reason:
        raise HTTPException(status_code=400, detail="A reason is required")
    # Validate giver_id and recipient_id exist
    giver = await crud_users.get_user(db, user_id=heart_record.giver_id)
    if not giver:
        raise HTTPException(status_code=404, detail=f"Giver user with id {heart_record.giver_id} not found")
    
    recipient = await crud_users.get_user(db, user_id=heart_record.recipient_id)
    if not recipient:
        raise HTTPException(status_code=404, detail=f"Recipient user with id {heart_record.recipient_id} not found")
    
    if heart_record.giver_id == heart_record.recipient_id:
        raise HTTPException(status_code=400, detail="Giver and recipient cannot be the same user")
        
    # Add more business logic from PRD here if needed (e.g., limits)
    # For V1, PRD mentions "Karma is instantly applied", "Approval flow is disabled"

    return await crud_heart_records.create_heart_record(db=db, heart_record=heart_record)

@router.get("/", response_model=schemas.HeartRecordPage)
async def read_all_heart_records(
    timeframe: str = Query("all", pattern=TIMEFRAME_REGEX),
    value: models.ValueEnum | None = None,
    giver_id: int | None = Query(default=None, gt=0),
    recipient_id: int | None = Query(default=None, gt=0),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve a filtered, paginated recognition feed."""
    timeframe = normalize_timeframe(timeframe)
    date_range = get_date_range(timeframe)
    start_date, end_date = date_range if date_range else (None, None)
    records, total = await crud_heart_records.get_heart_records_page(
        db,
        skip=skip,
        limit=limit,
        value=value,
        giver_id=giver_id,
        recipient_id=recipient_id,
        start_date=start_date,
        end_date=end_date,
    )
    items = [
        schemas.HeartRecordFeed(
            **schemas.HeartRecord.model_validate(record).model_dump(),
            giver_name=record.giver.name,
            recipient_name=record.recipient.name,
        )
        for record in records
    ]
    return schemas.HeartRecordPage(
        items=items,
        total=total,
        skip=skip,
        limit=limit,
        has_more=skip + len(items) < total,
    )

# Static path segments must be registered before dynamic "/{heart_record_id}"
# or requests like /hearts/user/1 are incorrectly captured as IDs.
@router.get("/user/{user_id}", response_model=List[schemas.HeartRecord])
async def read_user_heart_records(
    user_id: int, 
    received: bool | None = None, # Query param to filter by received (true) or given (false)
    skip: int = 0, limit: int = 100, 
    db: AsyncSession = Depends(get_db)
):
    user = await crud_users.get_user(db, user_id=user_id)
    if not user:
        raise HTTPException(status_code=404, detail=f"User with id {user_id} not found")

    if received is None:
        raise HTTPException(status_code=400, detail="Query parameter 'received' (true or false) is required")

    heart_records_list = await crud_heart_records.get_heart_records(
        db, user_id=user_id, received=received, skip=skip, limit=limit
    )
    return heart_records_list


@router.get("/{heart_record_id}", response_model=schemas.HeartRecord)
async def read_heart_record_by_id(heart_record_id: int, db: AsyncSession = Depends(get_db)):
    db_heart_record = await crud_heart_records.get_heart_record(db, heart_record_id=heart_record_id)
    if db_heart_record is None:
        raise HTTPException(status_code=404, detail="Heart record not found")
    return db_heart_record 