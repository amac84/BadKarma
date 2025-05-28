from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
import os
from dotenv import load_dotenv

# Import Base from your models file
from backend.models import Base  # Adjusted import path

load_dotenv() # Load environment variables from .env file

# Using a direct connection string for testing, now with 'localhost'
DATABASE_URL = os.getenv(
    "DATABASE_URL", 
    "postgresql+asyncpg://postgres:Acm1984@localhost:5432/heart_db"  # Changed 'badkarma' to 'localhost'
)

print(f"Attempting to use database URL: {DATABASE_URL}") # Updated print message

engine = create_async_engine(DATABASE_URL, echo=True)
AsyncSessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
    class_=AsyncSession
)

# Base is now imported from models.py

async def get_db() -> AsyncSession:
    """
    Dependency to get a database session.
    Ensures the session is closed after the request.
    """
    async with AsyncSessionLocal() as session:
        yield session

async def init_db():
    """
    Create all database tables defined by Base.metadata from models.py.
    """
    print(f"Initializing database with engine for: {engine.url}") # Added print for engine URL
    async with engine.begin() as conn:
        # For development, you might want to drop tables first
        # await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)

# To ensure Base from models.py is used for table creation, we can import it here
# and re-assign, or ensure models.py uses this Base. For now, we assume models.py
# will use its own Base, and we will call its create_all from main.py after importing models. 