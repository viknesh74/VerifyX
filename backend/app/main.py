"""Main FastAPI application entry point for VerifyX."""

from __future__ import annotations

import logging
import threading
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router as api_router
from app.config import APP_NAME
from app.detectors.model_registry import registry
from app.models.database import init_db

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("verifyx")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    logger.info("VerifyX SQLite database initialized.")
    threading.Thread(target=registry.preload_all, daemon=True).start()
    yield


app = FastAPI(
    title=f"{APP_NAME} Forensic API",
    description="AI-Powered Digital Content Authenticity & Deepfake Detection Platform",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5173",
        "http://localhost:5173",
        "http://127.0.0.1:4173",
        "http://localhost:4173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)


@app.get("/")
def root() -> dict[str, str]:
    return {
        "name": APP_NAME,
        "tagline": "Trust What You See. Verify What You Share.",
        "docs": "/docs",
        "health": "/api/health",
    }
