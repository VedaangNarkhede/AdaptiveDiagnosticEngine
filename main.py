"""
FastAPI Application — Computerized Adaptive Testing System

Entry point: uvicorn main:app --reload
"""

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from contextlib import asynccontextmanager
import os

from database import connect_db, close_db
from routes import router


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Manage application lifecycle — connect/disconnect MongoDB."""
    await connect_db()
    yield
    await close_db()


app = FastAPI(
    title="Adaptive Testing Engine",
    description="A professional Computerized Adaptive Testing system using 2PL IRT, Bayesian EAP estimation, and Gemini AI.",
    version="1.0.0",
    lifespan=lifespan,
)

# Mount static files for the frontend
static_dir = os.path.join(os.path.dirname(__file__), "static")
os.makedirs(static_dir, exist_ok=True)
app.mount("/static", StaticFiles(directory=static_dir), name="static")

# Include API routes
app.include_router(router)


@app.get("/")
async def serve_frontend():
    """Serve the single-page frontend application."""
    return FileResponse(os.path.join(static_dir, "index.html"))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
