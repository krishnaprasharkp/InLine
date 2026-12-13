from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import (
    hash_password,
    verify_password,
)
from app.models.user import User
from app.schemas.auth import UserRegister, UserLogin


class EmailAlreadyRegisteredError(Exception):
    pass


class InvalidCredentialsError(Exception):
    pass


DUMMY_PASSWORD_HASH = hash_password(
    "not-a-real-user-password"
)


def register_user(db: Session, data: UserRegister) -> User:
    user = User(
        email=data.email.lower(),
        password_hash=hash_password(data.password),
        role="customer",
    )

    db.add(user)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise EmailAlreadyRegisteredError() from None

    return user


def authenticate_user(db: Session, data: UserLogin) -> User:
    user = db.scalar(
        select(User).where(
            User.email == data.email.lower()
        )
    )

    stored_hash = (
        user.password_hash
        if user is not None
        else DUMMY_PASSWORD_HASH
    )

    password_valid = verify_password(
        data.password,
        stored_hash,
    )

    if user is None or not password_valid:
        raise InvalidCredentialsError()

    return user
