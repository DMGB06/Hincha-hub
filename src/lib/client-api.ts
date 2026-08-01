export type ApiOk<T> = { ok: true; data: T };
export type ApiFail = {
  ok: false;
  error: { code: string; message: string };
};

export class ClientApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "ClientApiError";
  }
}

export function isClientApiError(error: unknown): error is ClientApiError {
  return error instanceof ClientApiError;
}

export async function api<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const json = (await res.json()) as ApiOk<T> | ApiFail;
  if (!json.ok) {
    throw new ClientApiError(json.error.code, json.error.message, res.status);
  }
  return json.data;
}
