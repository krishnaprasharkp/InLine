from datetime import datetime, timedelta, timezone
from decimal import Decimal

from sqlalchemy import select

from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models.user import User
from app.models.event import Event


EVENTS = [
    ("INL-101", "After Hours", "Bengaluru",
     "concert", 7, "1499.00", 120),

    ("INL-102", "Future of Intelligence", "Hyderabad",
     "conference", 12, "799.00", 200),

    ("INL-103", "The Sunday Stage", "Mumbai",
     "theatre", 16, "599.00", 80),

    ("INL-104", "Beyond the Finish Line", "Pune",
     "sports", 21, "999.00", 150),

    ("INL-105", "Design Without Limits", "Ahmedabad",
     "conference", 25, "499.00", 60),

    ("INL-106", "Midnight Sessions", "New Delhi",
     "concert", 30, "1299.00", 0),
]


def seed():
    with SessionLocal() as db:
        accounts = [
            ("admin@example.com", "AdminDemo123!", "admin"),
            ("customer@example.com", "CustomerDemo123!", "customer"),
        ]

        for email, password, role in accounts:
            existing = db.scalar(
                select(User).where(User.email == email)
            )

            if existing is None:
                db.add(User(
                    email=email,
                    password_hash=hash_password(password),
                    role=role,
                ))

        now = datetime.now(timezone.utc)

        for code, name, venue, category, days, price, seats in EVENTS:
            existing = db.scalar(
                select(Event).where(Event.event_code == code)
            )

            if existing is None:
                db.add(Event(
                    event_code=code,
                    name=name,
                    venue=venue,
                    category=category,
                    event_datetime=now + timedelta(days=days),
                    ticket_price=Decimal(price),
                    seats_available=seats,
                ))

        db.commit()

    print("InLine demo data initialized successfully.")


if __name__ == "__main__":
    seed()
