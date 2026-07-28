# Passkey Auth (Web + iOS + Android)

Password login **and** WebAuthn passkeys, plus **QR cross-device login**: the React app shows a QR code; iOS/Android scan it and approve the web session after signing in.

## Architecture

```
┌─────────────┐     JWT / WebAuthn      ┌──────────────────┐
│  React Web  │◄───────────────────────►│  FastAPI + SQLite │
│  (QR show)  │     poll QR status      │  passkeys, users │
└──────┬──────┘                         └────────▲─────────┘
       │ QR: passkeyauth://qr-login?session_id=… │
       ▼                                         │
┌──────────────┐   password / passkey + approve  │
│ iOS / Android│─────────────────────────────────┘
└──────────────┘
```

| Layer | Stack |
|--------|--------|
| Backend | Python FastAPI, SQLAlchemy, SQLite, `webauthn`, JWT |
| Web | React + Vite + `@simplewebauthn/browser` + `qrcode.react` |
| iOS | SwiftUI, AuthenticationServices, AVFoundation QR |
| Android | Kotlin Compose, Credential Manager, ML Kit scanner |

### Auth flows

1. **Password** — register / login → JWT  
2. **Passkey** — begin options → authenticator → verify → JWT  
3. **QR login** — web `POST /api/qr/session` → show QR → phone signs in → `POST /api/qr/approve` → web poll returns JWT once  

## Quick start

### 1. Backend

```bash
cd passkey-auth/backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8001
```

API docs: http://localhost:8001/docs  

Optional `.env`:

```
RP_ID=localhost
ORIGIN=http://localhost:5173
SECRET_KEY=change-me
```

### 2. React web

```bash
cd passkey-auth/web
npm install
npm run dev
```

Open http://localhost:5173  

- **Password** / **Passkey** tabs for direct login  
- **QR code** tab: scan with the mobile apps  

### 3. iOS

```bash
cd passkey-auth/ios/PasskeyAuth
# if you have XcodeGen:
brew install xcodegen && xcodegen generate
open PasskeyAuth.xcodeproj
```

Or create a new iOS App in Xcode, set bundle id `com.passkeyauth.app`, add the Swift files under `PasskeyAuth/`, enable camera + URL scheme `passkeyauth`.

- Simulator API: `http://127.0.0.1:8001/api`  
- Device: set your Mac LAN IP in `APIClient.swift`  

### 4. Android

Open `passkey-auth/android` in Android Studio, sync Gradle, run on emulator.

- Emulator API host is `10.0.2.2` (see `BuildConfig.API_BASE`)  
- Physical device: change `API_BASE` to your Mac LAN IP  

## API map

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/api/auth/register` | Password register |
| POST | `/api/auth/login/password` | Password login |
| GET | `/api/auth/me` | Current user |
| POST | `/api/passkeys/register/begin` | WebAuthn register options |
| POST | `/api/passkeys/register/complete` | Finish passkey register |
| POST | `/api/passkeys/login/begin` | WebAuthn login options |
| POST | `/api/passkeys/login/complete` | Finish passkey login |
| POST | `/api/qr/session` | Create QR login session |
| GET | `/api/qr/session/{id}` | Poll (returns JWT once when approved) |
| POST | `/api/qr/approve` | Mobile approves (Bearer token) |

## Passkeys on real devices

Browser passkeys work on `localhost`. Native passkeys need:

- A real domain as `RP_ID`  
- Apple **Associated Domains** (`webcredentials:your.domain`)  
- Android **Digital Asset Links** for the package name  

Until then: use **password + QR approve** for cross-device login; register passkeys in Chrome on the web app.

## Project layout

```
passkey-auth/
  backend/          FastAPI + SQLite
  web/              React (QR + passkey + password)
  ios/PasskeyAuth/  SwiftUI sources + XcodeGen spec
  android/          Kotlin Compose app
```
