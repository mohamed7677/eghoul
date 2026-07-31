const TOKEN_KEY = "ghoul_admin_token";
export const ADMIN_UNAUTHORIZED_EVENT = "ghoul-admin-unauthorized";

export function getAdminToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function setAdminToken(token: string): void {
  sessionStorage.setItem(TOKEN_KEY, token);
}

export function clearAdminToken(): void {
  sessionStorage.removeItem(TOKEN_KEY);
}

export async function adminFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const token = getAdminToken();
  const headers = new Headers(init.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  const response = await fetch(input, { ...init, headers });
  if (response.status === 401) {
    clearAdminToken();
    window.dispatchEvent(new Event(ADMIN_UNAUTHORIZED_EVENT));
  }
  return response;
}
