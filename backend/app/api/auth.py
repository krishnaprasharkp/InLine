from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.security import create_access_token
from app.models.user import User
from app.schemas.auth import (
    UserRegister,
    UserResponse,
    UserLogin,
    TokenResponse,
)
from app.services.auth import (
    EmailAlreadyRegisteredError,
    InvalidCredentialsError,
    register_user,
    authenticate_user,
)
from app.services.rate_limit import enforce_rate_limits

router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"],
)


def client_identity(request: Request) -> str:
    if request.client:
        return request.client.host
    return "unknown"


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=201,
)
def register(
    data: UserRegister,
    request: Request,
    db: Session = Depends(get_db),
):
    enforce_rate_limits(
        db,
        [
            (
                "register_ip",
                client_identity(request),
                settings.registration_ip_limit,
                settings.registration_ip_window_seconds,
            ),
        ],
    )

    try:
        return register_user(db, data)
    except EmailAlreadyRegisteredError:
        raise HTTPException(
            status_code=409,
            detail="Email is already registered",
        ) from None


@router.post(
    "/login",
    response_model=TokenResponse,
)
def login(
    data: UserLogin,
    request: Request,
    db: Session = Depends(get_db),
):
    enforce_rate_limits(
        db,
        [
            (
                "login_account",
                str(data.email).strip().lower(),
                settings.login_account_limit,
                settings.login_account_window_seconds,
            ),
            (
                "login_ip",
                client_identity(request),
                settings.login_ip_limit,
                settings.login_ip_window_seconds,
            ),
        ],
    )

    try:
        user = authenticate_user(db, data)
    except InvalidCredentialsError:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        ) from None

    return TokenResponse(
        access_token=create_access_token(user.id)
    )


@router.get("/me", response_model=UserResponse)
def get_profile(
    user: User = Depends(get_current_user),
):
    return user
