import { ApiError } from "@/lib/api";

/** Default max JSON body for public APIs (32 KiB). */
export const MAX_JSON_BODY_BYTES = 32 * 1024;

/** Auth/login may be slightly larger but still capped. */
export const MAX_AUTH_BODY_BYTES = 8 * 1024;

/**
 * Read JSON with hard byte cap (Content-Length + actual buffer).
 * Prevents large-body CPU/memory DoS on serverless.
 */
export async function readJsonLimited<T = unknown>(
  req: Request,
  maxBytes: number = MAX_JSON_BODY_BYTES,
): Promise<T> {
  const contentLength = req.headers.get("content-length");
  if (contentLength) {
    const n = Number.parseInt(contentLength, 10);
    if (Number.isFinite(n) && n > maxBytes) {
      throw new ApiError("VALIDATION", "Pedido demasiado grande.", 413);
    }
  }

  const buffer = await req.arrayBuffer();
  if (buffer.byteLength > maxBytes) {
    throw new ApiError("VALIDATION", "Pedido demasiado grande.", 413);
  }
  if (buffer.byteLength === 0) {
    return {} as T;
  }

  try {
    return JSON.parse(new TextDecoder().decode(buffer)) as T;
  } catch {
    throw new ApiError("VALIDATION", "JSON inválido.", 400);
  }
}
