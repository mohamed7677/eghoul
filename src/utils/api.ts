// Shared JSON fetch helpers for all client/admin API calls.

export interface JsonResponse<T> {
  ok: boolean;
  status: number;
  data: T;
}

export async function getJSON<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Request failed (${res.status}) for ${url}`);
  }
  return (await res.json()) as T;
}

export async function postJSON<T = any>(url: string, body: unknown): Promise<JsonResponse<T>> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  let data: any = null;
  try {
    data = await res.json();
  } catch (err) {
    data = null;
  }

  return { ok: res.ok, status: res.status, data: data as T };
}
