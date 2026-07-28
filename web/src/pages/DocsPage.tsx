import { Link } from "react-router-dom";
import { SiteNav } from "../components/SiteNav";

const TOC = [
  { id: "status", label: "Status of This Memo" },
  { id: "abstract", label: "1. Abstract" },
  { id: "problems", label: "2. Current Problems" },
  { id: "idea", label: "3. Idea / Goals" },
  { id: "hld", label: "4. HLD Solution" },
  { id: "lld", label: "5. LLD" },
  { id: "crypto", label: "6. Cryptography" },
  { id: "storage", label: "7. Passkey Storage & Login" },
  { id: "api", label: "8. API Endpoints" },
  { id: "formats", label: "9. Message Formats" },
  { id: "timeouts", label: "10. Timeouts & Tokens" },
  { id: "security", label: "11. Security Considerations" },
  { id: "demo", label: "12. Demo Script" },
];

function HldDiagram() {
  return (
    <div className="diagram" role="img" aria-label="High level architecture diagram">
      <svg viewBox="0 0 720 420" className="diagram-svg">
        <defs>
          <marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6 Z" fill="#1f6b4a" />
          </marker>
        </defs>
        <rect x="40" y="40" width="150" height="70" rx="12" fill="#fff" stroke="#1f6b4a" strokeWidth="1.5" />
        <text x="115" y="72" textAnchor="middle" className="d-title">
          React
        </text>
        <text x="115" y="92" textAnchor="middle" className="d-sub">
          Password · Passkey · QR
        </text>
        <rect x="285" y="40" width="150" height="70" rx="12" fill="#fff" stroke="#1f6b4a" strokeWidth="1.5" />
        <text x="360" y="72" textAnchor="middle" className="d-title">
          iOS
        </text>
        <text x="360" y="92" textAnchor="middle" className="d-sub">
          Auth + QR scan
        </text>
        <rect x="530" y="40" width="150" height="70" rx="12" fill="#fff" stroke="#1f6b4a" strokeWidth="1.5" />
        <text x="605" y="72" textAnchor="middle" className="d-title">
          Android
        </text>
        <text x="605" y="92" textAnchor="middle" className="d-sub">
          Auth + QR scan
        </text>
        <line x1="115" y1="110" x2="360" y2="180" stroke="#1f6b4a" strokeWidth="1.5" markerEnd="url(#arrow)" />
        <line x1="360" y1="110" x2="360" y2="180" stroke="#1f6b4a" strokeWidth="1.5" markerEnd="url(#arrow)" />
        <line x1="605" y1="110" x2="360" y2="180" stroke="#1f6b4a" strokeWidth="1.5" markerEnd="url(#arrow)" />
        <rect x="210" y="180" width="300" height="80" rx="14" fill="#134833" />
        <text x="360" y="215" textAnchor="middle" fill="#f4fbf7" className="d-title-light">
          FastAPI Auth Service
        </text>
        <text x="360" y="238" textAnchor="middle" fill="#b8e0c8" className="d-sub-light">
          JWT · WebAuthn · QR · bcrypt
        </text>
        <line x1="360" y1="260" x2="360" y2="310" stroke="#1f6b4a" strokeWidth="1.5" markerEnd="url(#arrow)" />
        <rect x="230" y="310" width="260" height="70" rx="12" fill="#fff" stroke="#1f6b4a" strokeWidth="1.5" />
        <text x="360" y="342" textAnchor="middle" className="d-title">
          SQLite
        </text>
        <text x="360" y="362" textAnchor="middle" className="d-sub">
          users · passkeys[] · challenges · qr
        </text>
      </svg>
      <p className="diagram-caption">Figure 1 — High-level deployment / component view</p>
    </div>
  );
}

function LldSequence() {
  return (
    <div className="diagram" role="img" aria-label="Passkey login sequence">
      <svg viewBox="0 0 720 400" className="diagram-svg">
        <defs>
          <marker id="arrow2" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6 Z" fill="#1f6b4a" />
          </marker>
        </defs>
        <text x="90" y="28" textAnchor="middle" className="d-title">
          Client
        </text>
        <text x="360" y="28" textAnchor="middle" className="d-title">
          API
        </text>
        <text x="620" y="28" textAnchor="middle" className="d-title">
          Authenticator/DB
        </text>
        <line x1="90" y1="40" x2="90" y2="380" stroke="#c5dfd0" strokeWidth="2" />
        <line x1="360" y1="40" x2="360" y2="380" stroke="#c5dfd0" strokeWidth="2" />
        <line x1="620" y1="40" x2="620" y2="380" stroke="#c5dfd0" strokeWidth="2" />
        <line x1="90" y1="70" x2="360" y2="70" stroke="#1f6b4a" strokeWidth="1.5" markerEnd="url(#arrow2)" />
        <text x="225" y="62" textAnchor="middle" className="d-msg">
          login/begin
        </text>
        <line x1="360" y1="100" x2="620" y2="100" stroke="#1f6b4a" strokeWidth="1.5" markerEnd="url(#arrow2)" />
        <text x="490" y="92" textAnchor="middle" className="d-msg">
          store challenge
        </text>
        <line x1="360" y1="130" x2="90" y2="130" stroke="#1f6b4a" strokeWidth="1.5" markerEnd="url(#arrow2)" />
        <text x="225" y="122" textAnchor="middle" className="d-msg">
          options + allowCredentials
        </text>
        <line
          x1="90"
          y1="180"
          x2="620"
          y2="180"
          stroke="#134833"
          strokeWidth="1.5"
          strokeDasharray="4 3"
          markerEnd="url(#arrow2)"
        />
        <text x="360" y="172" textAnchor="middle" className="d-msg">
          credentials.get() / OS passkey UI
        </text>
        <line
          x1="620"
          y1="210"
          x2="90"
          y2="210"
          stroke="#134833"
          strokeWidth="1.5"
          strokeDasharray="4 3"
          markerEnd="url(#arrow2)"
        />
        <text x="360" y="202" textAnchor="middle" className="d-msg">
          assertion (signed challenge)
        </text>
        <line x1="90" y1="260" x2="360" y2="260" stroke="#1f6b4a" strokeWidth="1.5" markerEnd="url(#arrow2)" />
        <text x="225" y="252" textAnchor="middle" className="d-msg">
          login/complete
        </text>
        <line x1="360" y1="290" x2="620" y2="290" stroke="#1f6b4a" strokeWidth="1.5" markerEnd="url(#arrow2)" />
        <text x="490" y="282" textAnchor="middle" className="d-msg">
          verify + sign_count++
        </text>
        <line x1="360" y1="330" x2="90" y2="330" stroke="#1f6b4a" strokeWidth="1.5" markerEnd="url(#arrow2)" />
        <text x="225" y="322" textAnchor="middle" className="d-msg">
          JWT (HS256, 24h)
        </text>
      </svg>
      <p className="diagram-caption">Figure 2 — LLD sequence for passkey authentication</p>
    </div>
  );
}

function CryptoDiagram() {
  return (
    <div className="diagram" role="img" aria-label="Passkey key split">
      <svg viewBox="0 0 720 220" className="diagram-svg">
        <rect x="40" y="40" width="280" height="140" rx="14" fill="#134833" />
        <text x="180" y="80" textAnchor="middle" fill="#f4fbf7" className="d-title-light">
          Device / Authenticator
        </text>
        <text x="180" y="110" textAnchor="middle" fill="#b8e0c8" className="d-sub-light">
          Private key (never leaves)
        </text>
        <text x="180" y="132" textAnchor="middle" fill="#b8e0c8" className="d-sub-light">
          Secure Enclave / TPM / synced vault
        </text>
        <text x="180" y="154" textAnchor="middle" fill="#b8e0c8" className="d-sub-light">
          Signs challenge with user presence
        </text>

        <rect x="400" y="40" width="280" height="140" rx="14" fill="#fff" stroke="#1f6b4a" strokeWidth="1.5" />
        <text x="540" y="80" textAnchor="middle" className="d-title">
          Server (SQLite)
        </text>
        <text x="540" y="110" textAnchor="middle" className="d-sub">
          credential_id (bytes)
        </text>
        <text x="540" y="132" textAnchor="middle" className="d-sub">
          public_key (COSE bytes)
        </text>
        <text x="540" y="154" textAnchor="middle" className="d-sub">
          sign_count, transports, device_name
        </text>
      </svg>
      <p className="diagram-caption">Figure 3 — What is stored where (asymmetric split)</p>
    </div>
  );
}

export function DocsPage() {
  return (
    <div className="page docs-page rfc-page">
      <SiteNav />

      <header className="rfc-header panel">
        <p className="rfc-meta">Passkey Auth Working Group &nbsp;|&nbsp; Informational &nbsp;|&nbsp; July 2026</p>
        <h1 className="rfc-title">RFC: Multi-Factor Passkey Authentication with Password Fallback and QR Cross-Device Login</h1>
        <p className="rfc-meta">
          Category: Informational Demo Spec &nbsp;|&nbsp; Base URL: <code>http://localhost:8001/api</code> &nbsp;|&nbsp;
          Live UI: <Link to="/">Demo</Link>
        </p>
      </header>

      <div className="rfc-layout">
        <aside className="rfc-toc panel">
          <p className="story-kicker">Table of Contents</p>
          <ol>
            {TOC.map((item) => (
              <li key={item.id}>
                <a href={`#${item.id}`}>{item.label}</a>
              </li>
            ))}
          </ol>
        </aside>

        <article className="panel doc-section rfc-body">
          <section id="status">
            <h2>Status of This Memo</h2>
            <p>
              This document describes the design and wire protocol of the <strong>Passkey Auth</strong> demo:
              password login, WebAuthn/FIDO2 passkeys (multi-device), JWT sessions, and QR-approved web login.
              It is an informational RFC-style write-up for demos and interviews — not an IETF standards-track
              document.
            </p>
          </section>

          <section id="abstract">
            <h2>1. Abstract</h2>
            <p>
              Traditional password-only auth creates UX friction and phishing risk. This system proposes a
              unified identity layer where:
            </p>
            <ul>
              <li>Passkeys provide phishing-resistant proof using public-key cryptography</li>
              <li>Passwords remain available as a gradual-migration fallback (bcrypt)</li>
              <li>QR sessions hand a short-lived web login to an already-authenticated phone</li>
              <li>All successful methods mint the same HS256 JWT access token</li>
            </ul>
            <p>
              One account may register <strong>many passkeys</strong> (multi-device). The private key never
              reaches the server.
            </p>
          </section>

          <section id="problems">
            <h2>2. Current Problems</h2>
            <h3>2.1 Password-centric identity</h3>
            <ul>
              <li>Users forget passwords → reset loops and abandoned conversion</li>
              <li>Credential stuffing reuses leaked passwords across sites</li>
              <li>Phishing pages can capture typed secrets in real time</li>
            </ul>
            <h3>2.2 Server breach blast radius</h3>
            <p>
              If the server stores a shared secret (or weak hash), a database leak enables offline cracking and
              account takeover elsewhere. Even good bcrypt hashes are still “something that was stolen.”
            </p>
            <h3>2.3 Cross-device login gap</h3>
            <p>
              Users often trust a phone (biometrics) more than a shared laptop. Starting auth on the web and
              finishing safely on the phone needs a bounded, one-time handoff — not copying passwords.
            </p>
          </section>

          <section id="idea">
            <h2>3. Idea / Goals</h2>
            <ol>
              <li>
                <strong>G1 — Passkeys first:</strong> WebAuthn register/assert with origin + RP ID binding
              </li>
              <li>
                <strong>G2 — Password fallback:</strong> optional bcrypt password on the same user row
              </li>
              <li>
                <strong>G3 — Multi-device:</strong> N passkeys per user; no single-device hard limit
              </li>
              <li>
                <strong>G4 — Unified session:</strong> JWT after any successful proof
              </li>
              <li>
                <strong>G5 — QR handoff:</strong> 120s session, mobile Bearer approve, one-time web poll
              </li>
            </ol>
          </section>

          <section id="hld">
            <h2>4. High-Level Design (HLD) Solution</h2>
            <HldDiagram />
            <h3>4.1 Logical services</h3>
            <div className="table-wrap">
              <table className="doc-table">
                <thead>
                  <tr>
                    <th>Service</th>
                    <th>Responsibility</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Password Auth</td>
                    <td>Register/login, bcrypt verify, issue JWT</td>
                  </tr>
                  <tr>
                    <td>WebAuthn Service</td>
                    <td>Challenge store, registration &amp; assertion verify via <code>webauthn</code> lib</td>
                  </tr>
                  <tr>
                    <td>QR Session Store</td>
                    <td>pending → approved → consumed handoff</td>
                  </tr>
                  <tr>
                    <td>JWT Guard</td>
                    <td>Bearer decode (HS256), load user by <code>sub</code></td>
                  </tr>
                </tbody>
              </table>
            </div>
            <h3>4.2 Trust boundaries</h3>
            <ul>
              <li>Browser origin must match configured expected origins</li>
              <li>RP ID (demo: <code>localhost</code>) binds credentials to the relying party</li>
              <li>QR approve requires a valid mobile JWT</li>
              <li>Private keys and raw passwords never persist on the server</li>
            </ul>
          </section>

          <section id="lld">
            <h2>5. Low-Level Design (LLD)</h2>
            <h3>5.1 Data model</h3>
            <div className="table-wrap">
              <table className="doc-table">
                <thead>
                  <tr>
                    <th>Table</th>
                    <th>Key columns</th>
                    <th>Cardinality / notes</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <code>users</code>
                    </td>
                    <td>id, email, display_name, password_hash?</td>
                    <td>1 identity; password optional</td>
                  </tr>
                  <tr>
                    <td>
                      <code>passkey_credentials</code>
                    </td>
                    <td>credential_id, public_key, sign_count, transports, device_name</td>
                    <td>
                      <strong>N per user</strong> (multi-device)
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <code>webauthn_challenges</code>
                    </td>
                    <td>challenge, purpose, expires_at</td>
                    <td>TTL 5 min; deleted on use</td>
                  </tr>
                  <tr>
                    <td>
                      <code>qr_login_sessions</code>
                    </td>
                    <td>id, status, access_token?, consumed, expires_at</td>
                    <td>TTL 120s; token returned once</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <h3>5.2 Passkey login sequence</h3>
            <LldSequence />
            <h3>5.3 QR login sequence</h3>
            <pre className="code-block">{`React                         API                           Mobile
  | POST /qr/session ---------->|                              |
  | <- session_id + qr_payload -|                              |
  | show QR; poll 1.5s          |                              |
  |                             |<- scan + user already authed-|
  |                             |<- POST /qr/approve + JWT ----|
  |                             | status=approved; stash JWT   |
  | GET /qr/session/:id ------->|                              |
  | <- access_token (once) -----| consumed=true                |`}</pre>
          </section>

          <section id="crypto">
            <h2>6. How the Cryptography Works</h2>
            <CryptoDiagram />
            <h3>6.1 Passkeys (WebAuthn / FIDO2)</h3>
            <ul>
              <li>
                <strong>Registration:</strong> authenticator generates an asymmetric key pair (often ES256 /
                P-256). Attestation object carries the public key to the server.
              </li>
              <li>
                <strong>Authentication:</strong> server issues a random challenge. Authenticator signs over
                authenticatorData + clientDataHash with the private key after user verification (biometric /
                PIN).
              </li>
              <li>
                <strong>Server verify:</strong> reconstruct expected challenge, check RP ID hash / origin,
                verify signature with stored public key, ensure <code>sign_count</code> did not go backwards
                (clone signal).
              </li>
            </ul>
            <h3>6.2 Passwords</h3>
            <p>
              Passwords are hashed with <strong>bcrypt</strong> (Passlib). Only the hash is stored in{" "}
              <code>users.password_hash</code>. Verification is constant-time compare via the library.
            </p>
            <h3>6.3 JWT access tokens</h3>
            <pre className="code-block">{`alg: HS256
payload: { "sub": "<user_id>", "email": "<email>", "exp": <utc timestamp> }
secret:  settings.SECRET_KEY  (replace in production)
TTL:     24 hours (access_token_expire_minutes = 1440)`}</pre>
            <p>
              Protected routes decode the Bearer token, reject invalid/expired signatures, then load the user
              by <code>sub</code>.
            </p>
          </section>

          <section id="storage">
            <h2>7. How Passkeys Are Stored and Used at Login</h2>
            <h3>7.1 Storage (server)</h3>
            <p>Each successful registration inserts one row:</p>
            <pre className="code-block">{`passkey_credentials
  credential_id  BLOB   -- unique authenticator credential id
  public_key     BLOB   -- COSE public key bytes from verification
  sign_count     INT    -- anti-clone counter
  transports     TEXT?  -- JSON list e.g. ["internal","hybrid"]
  device_name    TEXT?  -- "This browser", "iPhone", ...
  user_id        FK     -- owner account`}</pre>
            <p>
              The private key is <strong>not</strong> in this table — it remains in the platform authenticator
              or password-manager passkey store.
            </p>
            <h3>7.2 Registration flow (create)</h3>
            <ol>
              <li>
                <code>POST /passkeys/register/begin</code> → options (challenge, rp, user, excludeCredentials)
              </li>
              <li>Client: <code>navigator.credentials.create()</code> / ASAuthorization / Credential Manager</li>
              <li>
                <code>POST /passkeys/register/complete</code> with attestation JSON → verify → insert row → JWT
              </li>
            </ol>
            <h3>7.3 Login flow (assert)</h3>
            <ol>
              <li>
                <code>POST /passkeys/login/begin</code> → options; if email given,{" "}
                <code>allowCredentials</code> lists all of that user’s credential ids (multi-device)
              </li>
              <li>Client: <code>navigator.credentials.get()</code> — OS may show multiple passkeys</li>
              <li>
                <code>POST /passkeys/login/complete</code> → match <code>rawId</code> to stored row → verify →
                bump sign_count → JWT
              </li>
            </ol>
            <h3>7.4 Multi-device rules</h3>
            <ul>
              <li>No API max on number of passkeys</li>
              <li>
                Re-registration of the same credential is discouraged via <code>excludeCredentials</code>
              </li>
              <li>Any registered passkey can authenticate the same account</li>
            </ul>
          </section>

          <section id="api">
            <h2>8. API Endpoints</h2>
            <p>
              All paths are prefixed with <code>/api</code>. JSON request/response. Success auth responses use
              the <code>TokenResponse</code> shape unless noted.
            </p>
            <div className="table-wrap">
              <table className="doc-table">
                <thead>
                  <tr>
                    <th>Method</th>
                    <th>Path</th>
                    <th>Auth</th>
                    <th>Purpose</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>POST</td>
                    <td>
                      <code>/auth/register</code>
                    </td>
                    <td>—</td>
                    <td>Create password account → JWT</td>
                  </tr>
                  <tr>
                    <td>POST</td>
                    <td>
                      <code>/auth/login/password</code>
                    </td>
                    <td>—</td>
                    <td>Password login → JWT</td>
                  </tr>
                  <tr>
                    <td>GET</td>
                    <td>
                      <code>/auth/me</code>
                    </td>
                    <td>Bearer</td>
                    <td>Current user profile</td>
                  </tr>
                  <tr>
                    <td>POST</td>
                    <td>
                      <code>/passkeys/register/begin</code>
                    </td>
                    <td>—</td>
                    <td>WebAuthn creation options</td>
                  </tr>
                  <tr>
                    <td>POST</td>
                    <td>
                      <code>/passkeys/register/complete</code>
                    </td>
                    <td>—</td>
                    <td>Verify attestation, store pubkey → JWT</td>
                  </tr>
                  <tr>
                    <td>POST</td>
                    <td>
                      <code>/passkeys/login/begin</code>
                    </td>
                    <td>—</td>
                    <td>WebAuthn request options</td>
                  </tr>
                  <tr>
                    <td>POST</td>
                    <td>
                      <code>/passkeys/login/complete</code>
                    </td>
                    <td>—</td>
                    <td>Verify assertion → JWT</td>
                  </tr>
                  <tr>
                    <td>POST</td>
                    <td>
                      <code>/qr/session</code>
                    </td>
                    <td>—</td>
                    <td>Create QR login session</td>
                  </tr>
                  <tr>
                    <td>GET</td>
                    <td>
                      <code>/qr/session/&#123;id&#125;</code>
                    </td>
                    <td>—</td>
                    <td>Poll status; JWT once when approved</td>
                  </tr>
                  <tr>
                    <td>POST</td>
                    <td>
                      <code>/qr/approve</code>
                    </td>
                    <td>Bearer</td>
                    <td>Mobile approves web session</td>
                  </tr>
                  <tr>
                    <td>GET</td>
                    <td>
                      <code>/health</code>
                    </td>
                    <td>—</td>
                    <td>Liveness + rp_id</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section id="formats">
            <h2>9. Message Formats</h2>
            <h3>9.1 TokenResponse (common)</h3>
            <pre className="code-block">{`{
  "access_token": "<jwt>",
  "token_type": "bearer",
  "user": {
    "id": 1,
    "email": "demo@example.com",
    "display_name": "Demo User",
    "has_password": true,
    "passkey_count": 2
  }
}`}</pre>
            <h3>9.2 Password register / login</h3>
            <pre className="code-block">{`POST /auth/register
{ "email": "...", "password": "...", "display_name": "..." }

POST /auth/login/password
{ "email": "...", "password": "..." }`}</pre>
            <h3>9.3 Passkey begin / complete (WebAuthn JSON)</h3>
            <pre className="code-block">{`POST /passkeys/register/begin
{ "email": "...", "display_name": "..." }
→ PublicKeyCredentialCreationOptionsJSON

POST /passkeys/register/complete
{
  "email": "...",
  "device_name": "This browser",
  "credential": { /* navigator.credentials.create result */ }
}

POST /passkeys/login/begin
{ "email": "..." | null }
→ PublicKeyCredentialRequestOptionsJSON

POST /passkeys/login/complete
{
  "email": "..." | null,
  "credential": { /* navigator.credentials.get result */ }
}`}</pre>
            <h3>9.4 QR payloads</h3>
            <pre className="code-block">{`POST /qr/session →
{
  "session_id": "<urlsafe>",
  "expires_at": "<iso8601>",
  "qr_payload": "passkeyauth://qr-login?session_id=<id>",
  "poll_url": "/api/qr/session/<id>"
}

POST /qr/approve  Authorization: Bearer <jwt>
{ "session_id": "<id>" }

GET /qr/session/<id> →
{ "session_id", "status": "pending|approved|expired",
  "access_token"?: "...", "user"?: { ... } }   // token only first approved poll`}</pre>
            <h3>9.5 Authorization header</h3>
            <pre className="code-block">{`Authorization: Bearer <access_token>`}</pre>
          </section>

          <section id="timeouts">
            <h2>10. Timeouts &amp; Token Lifetime</h2>
            <div className="table-wrap">
              <table className="doc-table">
                <thead>
                  <tr>
                    <th>Artifact</th>
                    <th>TTL</th>
                    <th>Failure mode</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>JWT access token</td>
                    <td>24h</td>
                    <td>401 Invalid / Not authenticated</td>
                  </tr>
                  <tr>
                    <td>WebAuthn challenge</td>
                    <td>5 min</td>
                    <td>400 Challenge expired / unknown</td>
                  </tr>
                  <tr>
                    <td>QR session</td>
                    <td>120s</td>
                    <td>status expired; approve rejected</td>
                  </tr>
                  <tr>
                    <td>QR JWT handoff</td>
                    <td>one poll</td>
                    <td>consumed; later polls omit token</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section id="security">
            <h2>11. Security Considerations</h2>
            <ul>
              <li>Passkeys resist phishing via origin/RP binding; no reusable server-side secret</li>
              <li>Challenges are single-use; sign_count detects many authenticator clones</li>
              <li>QR is short-lived and requires an authenticated approver</li>
              <li>Demo SECRET_KEY and localhost RP ID must be replaced for production</li>
              <li>Prefer HTTPS, Associated Domains / Digital Asset Links, shorter JWT + refresh, rate limits</li>
            </ul>
          </section>

          <section id="demo">
            <h2>12. Demo Script</h2>
            <ol>
              <li>
                Open <Link to="/">Demo</Link> → Register with password
              </li>
              <li>Create passkey on the home screen (repeat on another device to show multi-device)</li>
              <li>Sign out → Passkey tab → sign in</li>
              <li>Optional: QR tab → scan with iOS/Android → Approve</li>
            </ol>
            <p className="hint">
              Interactive try-it: <Link to="/">/</Link> &nbsp;·&nbsp; This RFC: <code>/docs</code>
            </p>
          </section>
        </article>
      </div>
    </div>
  );
}
