import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import User, QRLoginSession
from app.schemas import (
    RegisterRequest,
    LoginPasswordRequest,
    TokenResponse,
    UserOut,
    PasskeyRegisterBeginRequest,
    PasskeyRegisterCompleteRequest,
    PasskeyLoginBeginRequest,
    PasskeyLoginCompleteRequest,
    QRSessionCreateResponse,
    QRSessionStatusResponse,
    QRApproveRequest,
    MessageResponse,
)
from app.services.auth import (
    hash_password,
    verify_password,
    create_access_token,
    user_to_out,
    get_current_user,
)
from app.services import webauthn_service

router = APIRouter()


@router.post("/auth/register", response_model=TokenResponse)
def register(body: RegisterRequest, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == body.email.lower()).first()
    if existing and existing.password_hash:
        raise HTTPException(status_code=400, detail="Email already registered")
    if existing:
        existing.password_hash = hash_password(body.password)
        existing.display_name = body.display_name
        user = existing
    else:
        user = User(
            email=body.email.lower(),
            display_name=body.display_name,
            password_hash=hash_password(body.password),
        )
        db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token(user.id, user.email)
    return TokenResponse(access_token=token, user=user_to_out(user))


@router.post("/auth/login/password", response_model=TokenResponse)
def login_password(body: LoginPasswordRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == body.email.lower()).first()
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(user.id, user.email)
    return TokenResponse(access_token=token, user=user_to_out(user))


@router.get("/auth/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user_to_out(user)


@router.post("/passkeys/register/begin")
def passkey_register_begin(body: PasskeyRegisterBeginRequest, db: Session = Depends(get_db)):
    return webauthn_service.begin_registration(db, body.email, body.display_name)


@router.post("/passkeys/register/complete", response_model=TokenResponse)
def passkey_register_complete(body: PasskeyRegisterCompleteRequest, db: Session = Depends(get_db)):
    user = webauthn_service.complete_registration(db, body.email, body.credential, body.device_name)
    token = create_access_token(user.id, user.email)
    return TokenResponse(access_token=token, user=user_to_out(user))


@router.post("/passkeys/login/begin")
def passkey_login_begin(body: PasskeyLoginBeginRequest, db: Session = Depends(get_db)):
    return webauthn_service.begin_authentication(db, body.email)


@router.post("/passkeys/login/complete", response_model=TokenResponse)
def passkey_login_complete(body: PasskeyLoginCompleteRequest, db: Session = Depends(get_db)):
    user = webauthn_service.complete_authentication(db, body.credential, body.email)
    token = create_access_token(user.id, user.email)
    return TokenResponse(access_token=token, user=user_to_out(user))


@router.post("/qr/session", response_model=QRSessionCreateResponse)
def create_qr_session(db: Session = Depends(get_db)):
    session_id = secrets.token_urlsafe(24)
    expires = datetime.now(timezone.utc) + timedelta(seconds=settings.qr_session_ttl_seconds)
    row = QRLoginSession(id=session_id, status="pending", expires_at=expires)
    db.add(row)
    db.commit()
    qr_payload = f"passkeyauth://qr-login?session_id={session_id}"
    return QRSessionCreateResponse(
        session_id=session_id,
        expires_at=expires,
        qr_payload=qr_payload,
        poll_url=f"/api/qr/session/{session_id}",
    )


@router.get("/qr/session/{session_id}", response_model=QRSessionStatusResponse)
def qr_session_status(session_id: str, db: Session = Depends(get_db)):
    row = db.get(QRLoginSession, session_id)
    if not row:
        raise HTTPException(status_code=404, detail="Session not found")

    now = datetime.now(timezone.utc)
    exp = row.expires_at if row.expires_at.tzinfo else row.expires_at.replace(tzinfo=timezone.utc)
    if row.status == "pending" and exp < now:
        row.status = "expired"
        db.commit()

    if row.status == "approved" and not row.consumed and row.access_token and row.user_id:
        user = db.get(User, row.user_id)
        row.consumed = True
        db.commit()
        return QRSessionStatusResponse(
            session_id=session_id,
            status="approved",
            access_token=row.access_token,
            token_type="bearer",
            user=user_to_out(user) if user else None,
        )

    return QRSessionStatusResponse(session_id=session_id, status=row.status)


@router.post("/qr/approve", response_model=MessageResponse)
def approve_qr_session(
    body: QRApproveRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = db.get(QRLoginSession, body.session_id)
    if not row:
        raise HTTPException(status_code=404, detail="Session not found")
    now = datetime.now(timezone.utc)
    exp = row.expires_at if row.expires_at.tzinfo else row.expires_at.replace(tzinfo=timezone.utc)
    if exp < now or row.status == "expired":
        row.status = "expired"
        db.commit()
        raise HTTPException(status_code=400, detail="Session expired")
    if row.status != "pending":
        raise HTTPException(status_code=400, detail=f"Session already {row.status}")

    token = create_access_token(user.id, user.email)
    row.status = "approved"
    row.user_id = user.id
    row.access_token = token
    row.approved_at = now
    db.commit()
    return MessageResponse(message="Login approved for web session")


@router.get("/health")
def health():
    return {"status": "ok", "rp_id": settings.rp_id}
