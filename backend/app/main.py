from fastapi import FastAPI

from app.api.auth import router as auth_router
from app.api.events import router as events_router
from app.api.bookings import router as bookings_router

app = FastAPI(
    title="InLine API",
    description="Event ticket booking and management system",
    version="0.1.0",
)

app.include_router(auth_router)
app.include_router(events_router)
app.include_router(bookings_router)
