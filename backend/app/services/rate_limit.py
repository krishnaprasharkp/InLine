import hashlib
import hmac
import math

from datetime import datetime, timedelta, timezone

from fastapi import HTTPException
from sqlalchemy import delete, func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.rate_limit import AuthRateLimit


def hash_identity(identity: str) -> str:
    secret = settings.rate_limit_secret.get_secret_value()

    return hmac.new(
        secret.encode(),
        identity.encode(),
        hashlib.sha256,
    ).hexdigest()


def increment_counter(
    db: Session,
    scope: str,
    identity: str,
    limit: int,
    window_seconds: int,
    now: datetime,
) -> tuple[bool, int]:

    timestamp = int(now.timestamp())

    window_start = datetime.fromtimestamp(
        timestamp - timestamp % window_seconds,
        tz=timezone.utc,
    )

    expires_at = window_start + timedelta(
        seconds=window_seconds
    )

    statement = insert(AuthRateLimit).values(
        scope=scope,
        identity_hash=hash_identity(identity),
        window_start=window_start,
        request_count=1,
        expires_at=expires_at,
    )

    statement = statement.on_conflict_do_update(
        index_elements=[
            AuthRateLimit.scope,
            AuthRateLimit.identity_hash,
            AuthRateLimit.window_start,
        ],
        set_={
            "request_count":
                AuthRateLimit.request_count + 1
        },
        where=AuthRateLimit.request_count < limit,
    ).returning(AuthRateLimit.request_count)

    count = db.execute(statement).scalar_one_or_none()

    retry_after = max(
        1,
        math.ceil((expires_at - now).total_seconds()),
    )

    return count is not None, retry_after


def enforce_rate_limits(
    db: Session,
    policies: list[tuple[str, str, int, int]],
) -> None:

    retry_after = 0

    try:
        now = db.execute(
            select(func.clock_timestamp())
        ).scalar_one()

        for scope, identity, limit, window in sorted(policies):
            allowed, retry = increment_counter(
                db,
                scope,
                identity,
                limit,
                window,
                now,
            )

            if not allowed:
                retry_after = max(retry_after, retry)

        db.commit()

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=503,
            detail="Authentication temporarily unavailable",
        ) from None

    if retry_after:
        raise HTTPException(
            status_code=429,
            detail="Too many authentication requests",
            headers={"Retry-After": str(retry_after)},
        )


def cleanup_expired_counters(db: Session) -> None:
    db.execute(
        delete(AuthRateLimit).where(
            AuthRateLimit.expires_at <= func.now()
        )
    )
    db.commit()
