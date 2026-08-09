import os

from dotenv import load_dotenv
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker

from backend.models import Base

load_dotenv()

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+asyncpg://postgres:Acm1984@localhost:5432/heart_db",
)


def _env_to_bool(value: str | None, default: bool = False) -> bool:
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


SQLALCHEMY_ECHO = _env_to_bool(os.getenv("SQLALCHEMY_ECHO"), default=False)

engine = create_async_engine(DATABASE_URL, echo=SQLALCHEMY_ECHO, pool_pre_ping=True)
AsyncSessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
    class_=AsyncSession
)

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
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)