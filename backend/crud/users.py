from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from backend import models, schemas # Assuming models.py and schemas.py are in the same directory or adjust path

async def get_user(db: AsyncSession, user_id: int) -> models.User | None:
    result = await db.execute(
        select(models.User)
        .options(
            selectinload(models.User.hearts_given),
            selectinload(models.User.hearts_received)
        )
        .filter(models.User.id == user_id)
    )
    return result.scalars().first()

async def get_user_by_email(db: AsyncSession, email: str) -> models.User | None:
    result = await db.execute(select(models.User).filter(models.User.email == email))
    return result.scalars().first()

async def get_users(db: AsyncSession, skip: int = 0, limit: int = 100) -> list[models.User]:
    result = await db.execute(
        select(models.User)
        .options(
            selectinload(models.User.hearts_given),
            selectinload(models.User.hearts_received)
        )
        .offset(skip).limit(limit)
    )
    return list(result.scalars().all())

async def create_user(db: AsyncSession, user: schemas.UserCreate) -> models.User:
    user_data = user.model_dump()
    db_user_transient = models.User(**user_data)
    
    db.add(db_user_transient)
    await db.commit()
    await db.refresh(db_user_transient) # Ensure ID and other DB defaults are loaded

    # Fetch the newly created user with relationships loaded to ensure clean state for response
    created_user = await db.get(
        models.User,
        db_user_transient.id,
        options=[
            selectinload(models.User.hearts_given),
            selectinload(models.User.hearts_received)
        ]
    )
    if created_user is None:
        # This case should be rare if commit was successful and ID is valid
        raise Exception(f"Failed to retrieve user with id {db_user_transient.id} after creation")
        
    return created_user

async def update_user(db: AsyncSession, user_id: int, user_update: schemas.UserUpdate) -> models.User | None:
    db_user_to_update = await db.get(models.User, user_id)
    if db_user_to_update is None:
        return None
    
    update_data = user_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_user_to_update, key, value)
    
    db.add(db_user_to_update)
    await db.commit()
    # For update, re-fetching with get_user (which uses selectinload) is good practice
    # to ensure the returned object is consistent and relationships are fresh for the response.
    updated_user_with_rels = await get_user(db, user_id=db_user_to_update.id)
    return updated_user_with_rels

async def delete_user(db: AsyncSession, user_id: int) -> models.User | None:
    db_user = await get_user(db, user_id)
    if db_user is None:
        return None
    
    await db.delete(db_user)
    await db.commit()
    return db_user

async def get_user_by_name(db: AsyncSession, name: str) -> models.User | None:
    result = await db.execute(select(models.User).filter(models.User.name == name))
    return result.scalars().first() 