from datetime import timezone
from decimal import Decimal

from pydantic import (
    AwareDatetime,
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
)


class EventCreate(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True,
    )

    event_code: str = Field(min_length=1, max_length=50)
    name: str = Field(min_length=1, max_length=200)
    venue: str = Field(min_length=1, max_length=200)
    category: str = Field(min_length=1, max_length=100)
    event_datetime: AwareDatetime

    ticket_price: Decimal = Field(
        ge=0,
        max_digits=12,
        decimal_places=2,
    )

    seats_available: int = Field(
        ge=0,
        le=2147483647,
        strict=True,
    )

    @field_validator("event_code")
    @classmethod
    def normalize_code(cls, value):
        return value.upper()

    @field_validator("event_datetime")
    @classmethod
    def normalize_datetime(cls, value):
        return value.astimezone(timezone.utc)


class EventUpdate(EventCreate):
    pass


class EventResponse(EventCreate):
    id: int

    model_config = ConfigDict(from_attributes=True)


class AddSeatsRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    seats: int = Field(
        gt=0,
        le=2147483647,
        strict=True,
    )
