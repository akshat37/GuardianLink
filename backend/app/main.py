import os
import logging
from contextlib import asynccontextmanager

import redis.asyncio as aioredis
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

from app.config import settings
from app.routers import auth, users, sos, location, ws
from app.database import AsyncSessionLocal
from app.services.location_service import cleanup_old_snapshots

logger = logging.getLogger(__name__)

limiter = Limiter(key_func=get_remote_address)
scheduler = AsyncIOScheduler()


async def _cleanup_job():
    async with AsyncSessionLocal() as db:
        deleted = await cleanup_old_snapshots(db)
        logger.info(f"Cleanup: removed {deleted} old location snapshots")


@asynccontextmanager
async def lifespan(app: FastAPI):
    _init_firebase()

    redis_client = aioredis.from_url(settings.REDIS_URL, decode_responses=True)
    try:
        await redis_client.ping()
        logger.info("Redis connection established")
    except Exception as exc:
        logger.warning(f"Redis unavailable: {exc}")
    finally:
        await redis_client.aclose()

    scheduler.add_job(_cleanup_job, "cron", hour=2, minute=0)
    scheduler.start()
    logger.info("Scheduler started")

    yield

    scheduler.shutdown(wait=False)


def _init_firebase():
    if not settings.FIREBASE_PROJECT_ID:
        logger.warning("FIREBASE_PROJECT_ID not set — Firebase auth disabled")
        return
    try:
        import firebase_admin
        from firebase_admin import credentials
        if not firebase_admin._apps:
            cred_path = settings.FIREBASE_CREDENTIALS_PATH
            if os.path.exists(cred_path):
                cred = credentials.Certificate(cred_path)
            else:
                cred = credentials.ApplicationDefault()
            firebase_admin.initialize_app(cred, {"projectId": settings.FIREBASE_PROJECT_ID})
            logger.info("Firebase Admin SDK initialised")
    except Exception as exc:
        logger.warning(f"Firebase init failed (non-fatal in dev): {exc}")


app = FastAPI(
    title="GuardianLink API",
    version="1.0.0",
    description="Safety and SOS backend for gig delivery riders",
    lifespan=lifespan,
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/v1")
app.include_router(users.router, prefix="/api/v1")
app.include_router(sos.router, prefix="/api/v1")
app.include_router(location.router, prefix="/api/v1")
app.include_router(ws.router)


@app.get("/health", tags=["health"])
async def health_check():
    return {"status": "ok", "version": "1.0.0"}
