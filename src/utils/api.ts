// Shared client for the local API. Every failure (network, non-2xx, malformed
// body) becomes a thrown ApiError so callers cannot accidentally treat a failed
// request as a successful one.

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "ApiError";
    this.status = status;
  }
}

const NETWORK_ERROR_MESSAGE = "تعذر الاتصال بخادم مطبخ الغول.";
const GENERIC_ERROR_MESSAGE = "حدث خطأ غير متوقع أثناء تنفيذ الطلب.";

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const body = await response.json();
    if (body && typeof body.error === "string" && body.error.trim()) {
      return body.error;
    }
  } catch {
    // Body was not JSON (e.g. an HTML error page); fall back to the status.
  }
  return `فشل الطلب (${response.status} ${response.statusText})`.trim();
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, init);
  } catch (err) {
    throw new ApiError(NETWORK_ERROR_MESSAGE, 0, { cause: err });
  }

  if (!response.ok) {
    throw new ApiError(await readErrorMessage(response), response.status);
  }

  try {
    return (await response.json()) as T;
  } catch (err) {
    throw new ApiError("رد الخادم غير صالح (JSON غير مقروء).", response.status, { cause: err });
  }
}

export function apiPost<T>(path: string, body: unknown): Promise<T> {
  return apiRequest<T>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
}

export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error && err.message) return err.message;
  return GENERIC_ERROR_MESSAGE;
}
