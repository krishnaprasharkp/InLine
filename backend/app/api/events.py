from decimal import Decimal

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
    Response,
)
from pydantic import AwareDatetime
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import (
    get_current_user,
    require_admin,
)
from app.schemas.event import (
    AddSeatsRequest,
    EventCreate,
    EventResponse,
    EventUpdate,
)
from app.services import events as service

router = APIRouter(
    prefix="/api/events",
    tags=["Events"],
)


@router.post(
    "",
    response_model=EventResponse,
    status_code=201,
    dependencies=[Depends(require_admin)],
)
def create_event(
    data: EventCreate,
    db: Session = Depends(get_db),
):
    try:
        return service.create_event(db, data)
    except service.DuplicateEventCodeError:
        raise HTTPException(
            status_code=409,
            detail="Event code already exists",
        ) from None


@router.get(
    "",
    response_model=list[EventResponse],
    dependencies=[Depends(get_current_user)],
)
def list_events(db: Session = Depends(get_db)):
    return service.list_events(db)


@router.get(
    "/search",
    response_model=list[EventResponse],
    dependencies=[Depends(get_current_user)],
)
def search_events(
    name: str | None = None,
    venue: str | None = None,
    category: str | None = None,
    date_from: AwareDatetime | None = None,
    date_to: AwareDatetime | None = None,
    min_price: Decimal | None = Query(default=None, ge=0),
    max_price: Decimal | None = Query(default=None, ge=0),
    db: Session = Depends(get_db),
):
    if (
        min_price is not None
        and max_price is not None
        and min_price > max_price
    ):
        raise HTTPException(
            status_code=422,
            detail="Minimum price exceeds maximum price",
        )

    if (
        date_from is not None
        and date_to is not None
        and date_from > date_to
    ):
        raise HTTPException(
            status_code=422,
            detail="Invalid date range",
        )

    return service.list_events(
        db,
        name=name,
        venue=venue,
        category=category,
        date_from=date_from,
        date_to=date_to,
        min_price=min_price,
        max_price=max_price,
    )


@router.put(
    "/{event_id}",
    response_model=EventResponse,
    dependencies=[Depends(require_admin)],
)
def update_event(
    event_id: int,
    data: EventUpdate,
    db: Session = Depends(get_db),
):
    try:
        return service.update_event(db, event_id, data)

    except service.EventNotFoundError:
        raise HTTPException(
            status_code=404,
            detail="Event not found",
        ) from None

    except service.DuplicateEventCodeError:
        raise HTTPException(
            status_code=409,
            detail="Event code already exists",
        ) from None


@router.delete(
    "/{event_id}",
    status_code=204,
    dependencies=[Depends(require_admin)],
)
def delete_event(
    event_id: int,
    db: Session = Depends(get_db),
):
    try:
        service.delete_event(db, event_id)

    except service.EventNotFoundError:
        raise HTTPException(
            status_code=404,
            detail="Event not found",
        ) from None

    except service.EventHasBookingsError:
        raise HTTPException(
            status_code=409,
            detail="Cannot delete an event with booking history",
        ) from None

    return Response(status_code=204)


@router.post(
    "/{event_id}/add-seats",
    response_model=EventResponse,
    dependencies=[Depends(require_admin)],
)
def add_seats(
    event_id: int,
    data: AddSeatsRequest,
    db: Session = Depends(get_db),
):
    try:
        return service.add_seats(
            db, event_id, data.seats
        )

    except service.EventNotFoundError:
        raise HTTPException(
            status_code=404,
            detail="Event not found",
        ) from None

    except service.InventoryLimitError:
        raise HTTPException(
            status_code=409,
            detail="Seat inventory limit exceeded",
        ) from None

