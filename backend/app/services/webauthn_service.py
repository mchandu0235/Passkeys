from __future__ import annotations
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from webauthn import (
    generate_registration_options,
    verify_registration_response,
    generate_authentication_options,
    verify_authentication_response,
    options_to_json,
)
from webauthn.helpers import bytes_to_base64url, base64url_to_bytes
from webauthn.helpers.structs import (
    AuthenticatorSelectionCriteria,
    ResidentKeyRequirement,
    UserVerificationRequirement,
    PublicKeyCredentialDescriptor,
    AuthenticatorTransport,
)

from app.config import settings
from app.models import User, PasskeyCredential, WebAuthnChallenge
import json


CHALLENGE_TTL_SECONDS = 300


def _store_challenge(db: Session, challenge: str, purpose: str, user_id: int | None = None, email: str | None = None):
    db.query(WebAuthnChallenge).filter(WebAuthnChallenge.expires_at < datetime.now(timezone.utc)).delete()
    row = WebAuthnChallenge(
        challenge=challenge,
        purpose=purpose,
        user_id=user_id,
        email=email,
        expires_at=datetime.now(timezone.utc) + timedelta(seconds=CHALLENGE_TTL_SECONDS),
    )
    db.add(row)
    db.commit()


def _pop_challenge(db: Session, challenge_b64: str, purpose: str) -> WebAuthnChallenge:
    row = (
        db.query(WebAuthnChallenge)
        .filter(WebAuthnChallenge.challenge == challenge_b64, WebAuthnChallenge.purpose == purpose)
        .first()
    )
    if not row:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unknown or expired challenge")
    if row.expires_at.replace(tzinfo=timezone.utc) < datetime.now(timezone.utc):
        db.delete(row)
        db.commit()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Challenge expired")
    db.delete(row)
    db.commit()
    return row


def _transports_from_str(raw: str | None) -> list[AuthenticatorTransport] | None:
    if not raw:
        return None
    try:
        return [AuthenticatorTransport(t) for t in json.loads(raw)]
    except Exception:
        return None


def begin_registration(db: Session, email: str, display_name: str | None) -> dict:
    user = db.query(User).filter(User.email == email.lower()).first()
    if not user:
        if not display_name:
            raise HTTPException(status_code=400, detail="display_name required for new users")
        user = User(email=email.lower(), display_name=display_name, password_hash=None)
        db.add(user)
        db.commit()
        db.refresh(user)

    exclude = [
        PublicKeyCredentialDescriptor(id=c.credential_id, transports=_transports_from_str(c.transports))
        for c in user.credentials
    ]

    options = generate_registration_options(
        rp_id=settings.rp_id,
        rp_name=settings.rp_name,
        user_id=str(user.id).encode("utf-8"),
        user_name=user.email,
        user_display_name=user.display_name,
        exclude_credentials=exclude,
        authenticator_selection=AuthenticatorSelectionCriteria(
            resident_key=ResidentKeyRequirement.PREFERRED,
            user_verification=UserVerificationRequirement.PREFERRED,
        ),
    )
    _store_challenge(db, bytes_to_base64url(options.challenge), "register", user_id=user.id, email=user.email)
    return json.loads(options_to_json(options))


def complete_registration(db: Session, email: str, credential: dict, device_name: str | None) -> User:
    user = db.query(User).filter(User.email == email.lower()).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    expected_challenge = credential.get("response", {}).get("clientDataJSON")
    # Challenge is verified inside verify_registration_response via expected_challenge
    # We need the stored challenge — extract from clientData after decode is done by library;
    # we look up by matching: store challenge separately and pass it.
    # Parse challenge from clientDataJSON
    import base64

    client_data_b64 = credential["response"]["clientDataJSON"]
    # pad base64url
    padded = client_data_b64 + "=" * (-len(client_data_b64) % 4)
    client_data = json.loads(base64.urlsafe_b64decode(padded))
    challenge_b64 = client_data["challenge"]
    _pop_challenge(db, challenge_b64, "register")

    verification = verify_registration_response(
        credential=credential,
        expected_challenge=base64url_to_bytes(challenge_b64),
        expected_rp_id=settings.rp_id,
        expected_origin=settings.extra_origins,
    )

    transports = None
    if credential.get("response", {}).get("transports"):
        transports = json.dumps(credential["response"]["transports"])

    cred = PasskeyCredential(
        user_id=user.id,
        credential_id=verification.credential_id,
        public_key=verification.credential_public_key,
        sign_count=verification.sign_count,
        transports=transports,
        device_name=device_name or "Passkey",
    )
    db.add(cred)
    db.commit()
    db.refresh(user)
    return user


def begin_authentication(db: Session, email: str | None) -> dict:
    allow_credentials = None
    user_id = None
    stored_email = email.lower() if email else None

    if email:
        user = db.query(User).filter(User.email == email.lower()).first()
        if not user or not user.credentials:
            raise HTTPException(status_code=404, detail="No passkeys registered for this user")
        user_id = user.id
        allow_credentials = [
            PublicKeyCredentialDescriptor(id=c.credential_id, transports=_transports_from_str(c.transports))
            for c in user.credentials
        ]

    options = generate_authentication_options(
        rp_id=settings.rp_id,
        allow_credentials=allow_credentials,
        user_verification=UserVerificationRequirement.PREFERRED,
    )
    _store_challenge(
        db,
        bytes_to_base64url(options.challenge),
        "authenticate",
        user_id=user_id,
        email=stored_email,
    )
    return json.loads(options_to_json(options))


def complete_authentication(db: Session, credential: dict, email: str | None) -> User:
    import base64

    client_data_b64 = credential["response"]["clientDataJSON"]
    padded = client_data_b64 + "=" * (-len(client_data_b64) % 4)
    client_data = json.loads(base64.urlsafe_b64decode(padded))
    challenge_b64 = client_data["challenge"]
    _pop_challenge(db, challenge_b64, "authenticate")

    cred_id = base64url_to_bytes(credential["rawId"] if "rawId" in credential else credential["id"])
    stored = db.query(PasskeyCredential).filter(PasskeyCredential.credential_id == cred_id).first()
    if not stored:
        raise HTTPException(status_code=400, detail="Unknown credential")

    user = db.get(User, stored.user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if email and user.email != email.lower():
        raise HTTPException(status_code=400, detail="Credential does not match email")

    verification = verify_authentication_response(
        credential=credential,
        expected_challenge=base64url_to_bytes(challenge_b64),
        expected_rp_id=settings.rp_id,
        expected_origin=settings.extra_origins,
        credential_public_key=stored.public_key,
        credential_current_sign_count=stored.sign_count,
    )
    stored.sign_count = verification.new_sign_count
    db.commit()
    db.refresh(user)
    return user
