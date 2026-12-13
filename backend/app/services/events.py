from datetime import datetime, timezone

from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.event import Event
from app.schemas.event import EventCreate, EventUpdate


class EventNotFoundError(Exception):
    pass


class DuplicateEventCodeError(Exception):
    pass


class EventHasBookingsError(Exception):
    pass


class InventoryLimitError(Exception):
    pass


def commit_event(db: Session):
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()

        if getattr(exc.orig, "sqlstate", None) == "23505":
            raise DuplicateEventCodeError() from None

        raise


def create_event(db: Session, data: EventCreate) -> Event:
    event = Event(**data.model_dump())

    db.add(event)
    commit_event(db)
    db.refresh(event)

    return event


def get_event(
    db: Session,
    event_id: int,
    lock: bool = False,
) -> Event:
    statement = select(Event).where(Event.id == event_id)

    if lock:
        statement = statement.with_for_update()

    event = db.scalar(statement)

    if event is None:
        raise EventNotFoundError()

    return event


def list_events(
    db: Session,
    name=None,
    venue=None,
    category=None,
    date_from=None,
    date_to=None,
    min_price=None,
    max_price=None,
) -> list[Event]:
    statement = select(Event).where(
        Event.event_datetime > datetime.now(timezone.utc)
    )

    if name:
        statement = statement.where(
            Event.name.icontains(name, autoescape=True)
        )

    if venue:
        statement = statement.where(
            Event.venue.icontains(venue, autoescape=True)
        )

    if category:
        statement = statement.where(
            Event.category.icontains(
                category, autoescape=True
            )
        )

    if date_from is not None:
        statement = statement.where(
            Event.event_datetime >= date_from
        )

    if date_to is not None:
        statement = statement.where(
            Event.event_datetime <= date_to
        )

    if min_price is not None:
        statement = statement.where(
            Event.ticket_price >= min_price
        )

    if max_price is not None:
        statement = statement.where(
            Event.ticket_price <= max_price
        )

    statement = statement.order_by(
        Event.event_datetime,
        Event.id,
    )

    return list(db.scalars(statement).all())


def update_event(
    db: Session,
    event_id: int,
    data: EventUpdate,
) -> Event:
    event = get_event(db, event_id, lock=True)

    for key, value in data.model_dump(exclude={"seats_available"}).items():
        setattr(event, key, value)

    commit_event(db)
    db.refresh(event)

    return event


def delete_event(db: Session, event_id: int):
    event = get_event(db, event_id, lock=True)

    db.delete(event)

    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()

        if getattr(exc.orig, "sqlstate", None) == "23503":
            raise EventHasBookingsError() from None

        raise


def add_seats(
    db: Session,
    event_id: int,
    seats: int,
) -> Event:
    statement = (
        update(Event)
        .where(
            Event.id == event_id,
            Event.seats_available <= 2147483647 - seats,
        )
        .values(
            seats_available=Event.seats_available + seats
        )
        .returning(Event)
    )

    event = db.scalar(statement)

    if event is None:
        exists = db.get(Event, event_id)
        db.rollback()

        if exists is None:
            raise EventNotFoundError()

        raise InventoryLimitError()

    db.commit()

    return event

