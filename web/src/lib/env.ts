// VITE_WORKER_URL is set at build time via .env or the hosting provider.
export const WORKER_URL =
  (import.meta.env.VITE_WORKER_URL as string | undefined) ??
  "http://localhost:8787";

const PASSWORD_KEY = "commentator.password";

export function getPassword(): string | null {
  return sessionStorage.getItem(PASSWORD_KEY);
}

export function setPassword(value: string): void {
  sessionStorage.setItem(PASSWORD_KEY, value);
}

export function clearPassword(): void {
  sessionStorage.removeItem(PASSWORD_KEY);
}

export function authHeaders(): HeadersInit {
  const pw = getPassword();
  return pw ? { "x-commentator-auth": pw } : {};
}
