from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.user import User
from app.schemas.auth import UserRegister


class EmailAlreadyRegisteredError(Exception):
    pass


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
