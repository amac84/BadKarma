from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List

from backend import schemas
from backend.crud import users as crud_users # Corrected import for users crud operations
from backend.database import get_db

router = APIRouter(
    prefix="/users",
    tags=["Users"],
    responses={404: {"description": "Not found"}},
)

@router.post("/", response_model=schemas.UserSimple, status_code=status.HTTP_201_CREATED)
async def create_new_user(user: schemas.UserCreate, db: AsyncSession = Depends(get_db)):
    db_user_check = await crud_users.get_user_by_email(db, email=user.email)
    if db_user_check:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    created_user = await crud_users.create_user(db=db, user=user)
    return created_user # FastAPI will use UserSimple to serialize this

@router.get("/", response_model=List[schemas.User])
async def read_all_users(skip: int = 0, limit: int = 100, db: AsyncSession = Depends(get_db)):
    users = await crud_users.get_users(db, skip=skip, limit=limit)
    return users

@router.get("/{user_id}", response_model=schemas.User)
async def read_user_by_id(user_id: int, db: AsyncSession = Depends(get_db)):
    db_user = await crud_users.get_user(db, user_id=user_id)
    if db_user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return db_user

@router.put("/{user_id}", response_model=schemas.User)
async def update_existing_user(user_id: int, user: schemas.UserUpdate, db: AsyncSession = Depends(get_db)):
    db_user = await crud_users.update_user(db, user_id=user_id, user_update=user)
    if db_user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return db_user

@router.delete("/{user_id}", response_model=schemas.User)
async def delete_existing_user(user_id: int, db: AsyncSession = Depends(get_db)):
    db_user = await crud_users.delete_user(db, user_id=user_id)
    if db_user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return db_user 