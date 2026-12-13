from fastapi import FastAPI

from app.api.auth import router as auth_router

app = FastAPI(
    title="InLine API",
    description="Event ticket booking and management system",
    version="0.1.0",
)

app.include_router(auth_router)
