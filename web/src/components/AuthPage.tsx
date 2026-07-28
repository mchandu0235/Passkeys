import { useEffect, useState, type FormEvent } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  createQRSession,
  loginPasskey,
  loginPassword,
  pollQRSession,
  registerPasskey,
  registerPassword,
  type AuthResult,
} from "../api/client";

type Mode = "login" | "register";
type Tab = "password" | "passkey" | "qr";

type Props = {
  onAuth: (result: AuthResult) => void;
};

export function AuthPage({ onAuth }: Props) {
  const [mode, setMode] = useState<Mode>("login");
  const [tab, setTab] = useState<Tab>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [qrPayload, setQrPayload] = useState<string | null>(null);
  const [qrStatus, setQrStatus] = useState("");
  const [sessionId, setSessionId] = useState<string | null>(null);

  useEffect(() => {
    if (tab !== "qr") return;
    let cancelled = false;
    let timer: number | undefined;

    (async () => {
      try {
        setError(null);
        setQrStatus("Creating secure session…");
        const session = await createQRSession();
        if (cancelled) return;
        setSessionId(session.session_id);
        setQrPayload(session.qr_payload);
        setQrStatus("Scan with the iOS or Android app");

        timer = window.setInterval(async () => {
          try {
            const status = await pollQRSession(session.session_id);
            if (status.status === "approved" && status.access_token && status.user) {
              window.clearInterval(timer);
              onAuth({
                access_token: status.access_token,
                token_type: "bearer",
                user: status.user,
              });
            } else if (status.status === "expired") {
              setQrStatus("Session expired — refresh to try again");
              window.clearInterval(timer);
            }
          } catch {
            /* keep polling */
          }
        }, 1500);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "QR session failed");
      }
    })();

    return () => {
      cancelled = true;
      if (timer) window.clearInterval(timer);
    };
  }, [tab, onAuth]);

  async function onPasswordSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result =
        mode === "register"
          ? await registerPassword(email, password, displayName || email.split("@")[0])
          : await loginPassword(email, password);
      onAuth(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setBusy(false);
    }
  }

  async function onPasskey() {
    setBusy(true);
    setError(null);
    try {
      const result =
        mode === "register"
          ? await registerPasskey(email, displayName || email.split("@")[0])
          : await loginPasskey(email || undefined);
      onAuth(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Passkey failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <header className="hero">
        <p className="brand">Passkey Auth</p>
        <h1>{mode === "login" ? "Sign in securely" : "Create your account"}</h1>
        <p className="lede">
          Password, device passkeys, or scan a QR from your phone — multi-device passkeys supported.
        </p>
      </header>

      <main className="panel">
        <div className="mode-switch">
          <button type="button" className={mode === "login" ? "active" : ""} onClick={() => setMode("login")}>
            Sign in
          </button>
          <button
            type="button"
            className={mode === "register" ? "active" : ""}
            onClick={() => {
              setMode("register");
              setTab("password");
            }}
          >
            Register
          </button>
        </div>

        <div className="tabs">
          <button type="button" className={tab === "password" ? "active" : ""} onClick={() => setTab("password")}>
            Password
          </button>
          <button type="button" className={tab === "passkey" ? "active" : ""} onClick={() => setTab("passkey")}>
            Passkey
          </button>
          {mode === "login" && (
            <button type="button" className={tab === "qr" ? "active" : ""} onClick={() => setTab("qr")}>
              QR code
            </button>
          )}
        </div>

        {error && <p className="error">{error}</p>}

        {tab === "password" && (
          <form onSubmit={onPasswordSubmit} className="form">
            {mode === "register" && (
              <label>
                Display name
                <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} required />
              </label>
            )}
            <label>
              Email
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" />
            </label>
            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                autoComplete={mode === "register" ? "new-password" : "current-password"}
              />
            </label>
            <button type="submit" className="primary" disabled={busy}>
              {busy ? "Working…" : mode === "register" ? "Create account" : "Sign in"}
            </button>
          </form>
        )}

        {tab === "passkey" && (
          <div className="form">
            {mode === "register" && (
              <label>
                Display name
                <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} required />
              </label>
            )}
            <label>
              Email {mode === "login" && <span className="hint">(optional for discoverable passkeys)</span>}
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required={mode === "register"}
              />
            </label>
            <button
              type="button"
              className="primary"
              disabled={busy || (mode === "register" && !email)}
              onClick={onPasskey}
            >
              {busy ? "Waiting for authenticator…" : mode === "register" ? "Create passkey" : "Sign in with passkey"}
            </button>
            <p className="hint">You can register passkeys on multiple devices for the same account.</p>
          </div>
        )}

        {tab === "qr" && (
          <div className="qr-block">
            {qrPayload ? (
              <>
                <div className="qr-frame">
                  <QRCodeSVG value={qrPayload} size={220} level="M" includeMargin />
                </div>
                <p className="qr-status">{qrStatus}</p>
                <p className="hint mono">session: {sessionId}</p>
                <button
                  type="button"
                  className="ghost"
                  onClick={() => {
                    setQrPayload(null);
                    setSessionId(null);
                    setTab("password");
                    requestAnimationFrame(() => setTab("qr"));
                  }}
                >
                  Refresh QR
                </button>
              </>
            ) : (
              <p className="qr-status">Preparing QR…</p>
            )}
          </div>
        )}
      </main>
    </>
  );
}
