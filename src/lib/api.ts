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
  | "RATE_LIMITED"
  | "ALIAS_TAKEN"
  | "PROFILE_ALREADY_EXISTS"
  | "PROFILE_NOT_FOUND"
  | "NO_RECOVERY_NOT_ACCEPTED"
  | "INVALID_CREDENTIALS";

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
  console.error(`[hh] level=error area=api code=UNHANDLED`);
  console.error(error);
  return Response.json(
    {
      ok: false,
      error: { code: "VALIDATION", message: "Algo salió mal. Probá de nuevo." },
    },
    { status: 500 },
  );
}
