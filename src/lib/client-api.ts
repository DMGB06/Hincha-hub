export type ApiOk<T> = { ok: true; data: T };
export type ApiFail = {
  ok: false;
  error: { code: string; message: string };
};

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
    throw new Error(json.error.message);
  }
  return json.data;
}
