from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.booking import (
    BookingRequest,
    BookingResponse,
)
from app.services import bookings as service
from app.services.events import EventNotFoundError

router = APIRouter(tags=["Bookings"])


@router.post(
    "/api/events/{event_id}/book",
    response_model=BookingResponse,
    status_code=201,
)
def book_event(
    event_id: int,
    data: BookingRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return service.book_tickets(
            db,
            event_id,
            user.id,
            data.tickets,
        )

    except EventNotFoundError:
        raise HTTPException(
            status_code=404,
            detail="Event not found",
        ) from None

    except service.InsufficientSeatsError:
        raise HTTPException(
            status_code=409,
            detail="Not enough seats available",
        ) from None

    except service.EventStartedError:
        raise HTTPException(
            status_code=409,
            detail="Event has already started",
        ) from None


@router.get(
    "/api/bookings/me",
    response_model=list[BookingResponse],
)
def my_bookings(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return service.list_user_bookings(
        db, user.id
    )


@router.post(
    "/api/bookings/{booking_id}/cancel",
    response_model=BookingResponse,
)
def cancel_booking(
    booking_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return service.cancel_booking(
            db, booking_id, user.id
        )

    except service.BookingNotFoundError:
        raise HTTPException(
            status_code=404,
            detail="Booking not found",
        ) from None

    except service.BookingOwnershipError:
        raise HTTPException(
            status_code=403,
            detail="You do not own this booking",
        ) from None

    except service.BookingAlreadyCancelledError:
        raise HTTPException(
            status_code=409,
            detail="Booking is already cancelled",
        ) from None

    except service.EventStartedError:
        raise HTTPException(
            status_code=409,
            detail="Cannot cancel after event starts",
        ) from None

    except service.CancellationInventoryError:
        raise HTTPException(
            status_code=409,
            detail="Seat inventory limit exceeded",
        ) from None
