from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class BookingRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    tickets: int = Field(
        gt=0,
        le=2147483647,
        strict=True,
    )


class BookingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    event_id: int
    tickets: int
    total_price: Decimal
    status: Literal["confirmed", "cancelled"]
    booked_at: datetime
    cancelled_at: datetime | None
