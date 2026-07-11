import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { fieldErrors } from "./validation";
import {
  ConflictError,
  NotFoundError,
  UnauthorizedError,
  ValidationFailedError,
} from "./errors";

// Consistent JSON envelopes so the client always knows the shape of a response.
//   success -> { data: ... }
//   error   -> { error: { message, fields? } }

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ data }, init);
}

export function created<T>(data: T) {
  return NextResponse.json({ data }, { status: 201 });
}

export function fail(
  message: string,
  status = 400,
  fields?: Record<string, string>,
) {
  return NextResponse.json({ error: { message, fields } }, { status });
}

/** Turn a ZodError into a 422 with per-field messages. */
export function validationError(error: ZodError) {
  return fail("Please fix the highlighted fields.", 422, fieldErrors(error));
}

/**
 * Wrap a route handler so unexpected throws become a clean 500 instead of leaking
 * stack traces, while Zod errors become 422s.
 */
export function withErrorHandling<Args extends unknown[]>(
  handler: (...args: Args) => Promise<NextResponse>,
) {
  return async (...args: Args): Promise<NextResponse> => {
    try {
      return await handler(...args);
    } catch (err) {
      if (err instanceof ZodError) return validationError(err);
      if (err instanceof ValidationFailedError)
        return fail(err.message, 422, err.fields);
      if (err instanceof UnauthorizedError) return fail(err.message, 401);
      if (err instanceof NotFoundError) return fail(err.message, 404);
      if (err instanceof ConflictError) return fail(err.message, 409);
      console.error("[api] Unhandled error:", err);
      return fail("Something went wrong. Please try again.", 500);
    }
  };
}
