const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export class ApiError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public code: string,
  ) {
    super(message);
  }
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let payload: any = null;
    try {
      payload = await res.json();
    } catch {
      // non-JSON error body - fall through to generic message
    }
    throw new ApiError(
      payload?.message ?? "Something went wrong. Please try again.",
      res.status,
      payload?.code ?? 'ERROR',
    );
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  base: API_URL,

  async get<T>(path: string): Promise<T> {
    const res = await fetch(`${API_URL}${path}`, { cache: 'no-store' });
    return handleResponse<T>(res);
  },

  async post<T>(path: string, body?: unknown): Promise<T> {
    const res = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    return handleResponse<T>(res);
  },

  async delete<T>(path: string): Promise<T> {
    const res = await fetch(`${API_URL}${path}`, { method: 'DELETE' });
    return handleResponse<T>(res);
  },

  async upload<T>(path: string, formData: FormData): Promise<T> {
    const res = await fetch(`${API_URL}${path}`, { method: 'POST', body: formData });
    return handleResponse<T>(res);
  },
};
