from pathlib import Path

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT_DIR = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    database_url: str
    jwt_secret: SecretStr
    jwt_expiry_minutes: int = 30

    # Authentication rate limiting
    login_account_limit: int = Field(default=5, gt=0)
    login_account_window_seconds: int = Field(default=60, gt=0)

    login_ip_limit: int = Field(default=30, gt=0)
    login_ip_window_seconds: int = Field(default=60, gt=0)

    registration_ip_limit: int = Field(default=5, gt=0)
    registration_ip_window_seconds: int = Field(default=300, gt=0)

    rate_limit_secret: SecretStr = Field(min_length=32)

    model_config = SettingsConfigDict(
        env_file=ROOT_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
