from datetime import datetime
from typing import Any, Dict, Optional

from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    display_name: str = Field(min_length=1, max_length=255)


class LoginPasswordRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserOut"


class UserOut(BaseModel):
    id: int
    email: EmailStr
    display_name: str
    has_password: bool
    passkey_count: int

    class Config:
        from_attributes = True


class PasskeyRegisterBeginRequest(BaseModel):
    email: EmailStr
    display_name: Optional[str] = None


class PasskeyRegisterCompleteRequest(BaseModel):
    email: EmailStr
    credential: Dict[str, Any]
    device_name: Optional[str] = None


class PasskeyLoginBeginRequest(BaseModel):
    email: Optional[EmailStr] = None


class PasskeyLoginCompleteRequest(BaseModel):
    credential: Dict[str, Any]
    email: Optional[EmailStr] = None


class QRSessionCreateResponse(BaseModel):
    session_id: str
    expires_at: datetime
    # Deep link / payload encoded in QR
    qr_payload: str
    poll_url: str


class QRSessionStatusResponse(BaseModel):
    session_id: str
    status: str
    access_token: Optional[str] = None
    token_type: Optional[str] = None
    user: Optional[UserOut] = None


class QRApproveRequest(BaseModel):
    session_id: str


class MessageResponse(BaseModel):
    message: str


TokenResponse.model_rebuild()
