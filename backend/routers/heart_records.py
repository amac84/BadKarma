from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List

from backend import schemas, models # Import models for type hinting if needed for response_model details
from backend.crud import heart_records as crud_heart_records
from backend.crud import users as crud_users # To check if users exist
from backend.database import get_db

router = APIRouter(
    prefix="/hearts",
    tags=["Hearts"],
    responses={404: {"description": "Not found"}},
)

@router.post("/", response_model=schemas.HeartRecord, status_code=status.HTTP_201_CREATED)
async def create_new_heart_record(heart_record: schemas.HeartRecordCreate, db: AsyncSession = Depends(get_db)):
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

@router.get("/", response_model=List[schemas.HeartRecord])
async def read_all_heart_records(skip: int = 0, limit: int = 100, db: AsyncSession = Depends(get_db)):
    """Retrieve all heart records, paginated."""
    heart_records_list = await crud_heart_records.get_all_heart_records(db, skip=skip, limit=limit)
    return heart_records_list

@router.get("/{heart_record_id}", response_model=schemas.HeartRecord)
async def read_heart_record_by_id(heart_record_id: int, db: AsyncSession = Depends(get_db)):
    db_heart_record = await crud_heart_records.get_heart_record(db, heart_record_id=heart_record_id)
    if db_heart_record is None:
        raise HTTPException(status_code=404, detail="Heart record not found")
    return db_heart_record

# Endpoint to get heart records for a specific user (either given or received)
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
        # If 'received' is not specified, perhaps return all records involving the user (both given and received)
        # This would require a modification in the CRUD function or a new one.
        # For now, let's stick to the PRD's "Toggle: Received vs. Granted ❤️" for leaderboards/feeds.
        # This endpoint can be more specific for now.
        raise HTTPException(status_code=400, detail="Query parameter 'received' (true or false) is required")

    heart_records_list = await crud_heart_records.get_heart_records(
        db, user_id=user_id, received=received, skip=skip, limit=limit
    )
    return heart_records_list 