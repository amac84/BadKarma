import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.database import init_db
from backend.routers import users as users_router
from backend.routers import heart_records as heart_records_router
from backend.routers import teams_bot as teams_bot_router
from backend.routers import leaderboard as leaderboard_router
from backend.routers import reports as reports_router
from backend.routers import settings as settings_router

logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Application startup")
    await init_db()
    logger.info("Database tables initialized")
    yield
    logger.info("Application shutdown")

app = FastAPI(
    title="Treewalk ❤️ Recognition System API",
    description="API for managing ❤️ points, users, and values for Treewalk employee recognition.",
    version="0.1.0",
    lifespan=lifespan
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

@app.get("/health", tags=["Health"])
async def health_check():
    """
    Simple health check endpoint.
    """
    return {"status": "ok"}

# Include routers
app.include_router(users_router.router, prefix="/api")
app.include_router(heart_records_router.router, prefix="/api")
app.include_router(teams_bot_router.router, prefix="/api")
app.include_router(leaderboard_router.router, prefix="/api")
app.include_router(reports_router.router, prefix="/api")
app.include_router(settings_router.router, prefix="/api")

# Further endpoints for ❤️ points (HeartRecord), users, values, etc. will be added here.