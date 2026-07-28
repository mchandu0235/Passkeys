import { startRegistration, startAuthentication } from "@simplewebauthn/browser";
import type {
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/browser";

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8001/api";

export type User = {
  id: number;
  email: string;
  display_name: string;
  has_password: boolean;
  passkey_count: number;
};

export type AuthResult = {
  access_token: string;
  token_type: string;
  user: User;
};

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(typeof err.detail === "string" ? err.detail : JSON.stringify(err.detail));
  }
  return res.json();
}

export function authHeaders(token: string) {
  return { Authorization: `Bearer ${token}` };
}

export async function registerPassword(
  email: string,
  password: string,
  displayName: string
): Promise<AuthResult> {
  return request("/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password, display_name: displayName }),
  });
}

export async function loginPassword(email: string, password: string): Promise<AuthResult> {
  return request("/auth/login/password", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function registerPasskey(
  email: string,
  displayName: string,
  deviceName?: string
): Promise<AuthResult> {
  const options = await request<PublicKeyCredentialCreationOptionsJSON>("/passkeys/register/begin", {
    method: "POST",
    body: JSON.stringify({ email, display_name: displayName }),
  });
  const credential = await startRegistration({ optionsJSON: options });
  return request("/passkeys/register/complete", {
    method: "POST",
    body: JSON.stringify({ email, credential, device_name: deviceName ?? "Browser" }),
  });
}

export async function loginPasskey(email?: string): Promise<AuthResult> {
  const options = await request<PublicKeyCredentialRequestOptionsJSON>("/passkeys/login/begin", {
    method: "POST",
    body: JSON.stringify({ email: email || null }),
  });
  const credential = await startAuthentication({ optionsJSON: options });
  return request("/passkeys/login/complete", {
    method: "POST",
    body: JSON.stringify({ credential, email: email || null }),
  });
}

export type QRSession = {
  session_id: string;
  expires_at: string;
  qr_payload: string;
  poll_url: string;
};

export async function createQRSession(): Promise<QRSession> {
  return request("/qr/session", { method: "POST" });
}

export async function pollQRSession(sessionId: string): Promise<{
  session_id: string;
  status: string;
  access_token?: string;
  user?: User;
}> {
  return request(`/qr/session/${sessionId}`);
}

export async function fetchMe(token: string): Promise<User> {
  return request("/auth/me", { headers: authHeaders(token) });
}
