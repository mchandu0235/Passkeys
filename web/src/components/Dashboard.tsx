import { useState } from "react";
import { Link } from "react-router-dom";
import { registerPasskey, type User } from "../api/client";

type Props = {
  user: User;
  onUserUpdate: (user: User) => void;
  onLogout: () => void;
};

export function Dashboard({ user, onUserUpdate, onLogout }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function addPasskey() {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const result = await registerPasskey(user.email, user.display_name, "This browser");
      onUserUpdate(result.user);
      setMessage(
        `Passkey saved (${result.user.passkey_count} total). Add more from other devices — multi-device is supported.`
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create passkey");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <header className="hero">
        <p className="brand">Passkey Auth</p>
        <h1>Welcome, {user.display_name}</h1>
        <p className="lede">
          Add a passkey on this device. Same account can hold many passkeys across devices.{" "}
          <Link to="/docs">Read docs</Link>
        </p>
      </header>

      <main className="panel dashboard">
        <dl className="meta">
          <div>
            <dt>Email</dt>
            <dd>{user.email}</dd>
          </div>
          <div>
            <dt>Password</dt>
            <dd>{user.has_password ? "Enabled" : "Not set"}</dd>
          </div>
          <div>
            <dt>Passkeys (multi-device)</dt>
            <dd>{user.passkey_count}</dd>
          </div>
        </dl>

        {error && <p className="error">{error}</p>}
        {message && <p className="success">{message}</p>}

        <button type="button" className="primary" disabled={busy} onClick={addPasskey}>
          {busy ? "Waiting for authenticator…" : "Create passkey on this device"}
        </button>
        <p className="hint">
          Click again on another browser or phone (while signed in) to register an additional passkey. There is
          no single-device limit.
        </p>

        <button type="button" className="ghost" onClick={onLogout}>
          Sign out
        </button>
      </main>
    </>
  );
}
