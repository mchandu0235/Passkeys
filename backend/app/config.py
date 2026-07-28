from typing import List

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    app_name: str = "Passkey Auth"
    secret_key: str = "dev-secret-change-in-production-use-openssl-rand"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24

    # WebAuthn / Passkeys — use localhost for local; set to your host for devices
    rp_id: str = "localhost"
    rp_name: str = "Passkey Auth"
    origin: str = "http://localhost:5173"
    # Extra origins for mobile deep links / native apps (Android/iOS use package/bundle)
    extra_origins: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
    ]

    database_url: str = "sqlite:///./passkey_auth.db"
    qr_session_ttl_seconds: int = 120

    class Config:
        env_file = ".env"


settings = Settings()
