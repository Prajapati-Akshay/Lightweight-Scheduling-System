// Thin fetch wrapper for the browser. Normalizes the { data } / { error } envelope
// into either a resolved value or a thrown ApiError carrying field-level messages.

export class ApiError extends Error {
  status: number;
  fields?: Record<string, string>;
  constructor(message: string, status: number, fields?: Record<string, string>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fields = fields;
  }
}

export async function apiFetch<T>(
  input: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(input, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  let body: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      // Non-JSON response (e.g. an unexpected proxy error page).
    }
  }

  if (!res.ok) {
    const err = (body as { error?: { message?: string; fields?: Record<string, string> } } | null)?.error;
    throw new ApiError(
      err?.message ?? `Request failed (${res.status}).`,
      res.status,
      err?.fields,
    );
  }

  return (body as { data: T }).data;
}
