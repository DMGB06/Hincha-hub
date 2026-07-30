export type ApiErrorCode =
  | "UNAUTHORIZED"
  | "VALIDATION"
  | "NICK_INVALID"
  | "PRACTICE_LIMIT"
  | "DAILY_LOCKED"
  | "CONTENT_UNAVAILABLE"
  | "TOO_LATE"
  | "SESSION_NOT_FOUND"
  | "ALREADY_SUBMITTED"
  | "ROOM_NOT_FOUND"
  | "ROOM_FULL"
  | "ROOM_PLAYING"
  | "ROOM_CLOSED"
  | "NICK_TAKEN"
  | "NOT_HOST"
  | "PHASE_INVALID"
  | "ALREADY_ANSWERED"
  | "FORBIDDEN"
  | "RATE_LIMITED";

export class ApiError extends Error {
  constructor(
    public code: ApiErrorCode,
    message: string,
    public status = 400,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function ok<T>(data: T) {
  return Response.json({ ok: true, data });
}

export function fail(error: unknown) {
  if (error instanceof ApiError) {
    return Response.json(
      { ok: false, error: { code: error.code, message: error.message } },
      { status: error.status },
    );
  }
  console.error(error);
  return Response.json(
    {
      ok: false,
      error: { code: "VALIDATION", message: "Algo salió mal. Probá de nuevo." },
    },
    { status: 500 },
  );
}
