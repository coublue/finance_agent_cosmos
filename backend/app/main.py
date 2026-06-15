from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.routes import analysis_router, local_data_router

settings = get_settings()

app = FastAPI(
    title="Finance Agent Cosmos API",
    version="0.1.0",
    description="Educational finance analysis API for Finance Agent Cosmos V1.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(local_data_router)
app.include_router(analysis_router)


@app.get("/health")
def health_check() -> dict[str, str]:
    return {
        "status": "ok",
        "service": settings.app_name,
        "mode": "education",
    }
