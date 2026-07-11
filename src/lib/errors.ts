// Domain errors mapped to HTTP status codes by the route handlers.

export class UnauthorizedError extends Error {
  constructor(message = "You must be signed in.") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export class NotFoundError extends Error {
  constructor(message = "Not found.") {
    super(message);
    this.name = "NotFoundError";
  }
}

export class ConflictError extends Error {
  constructor(message = "Conflict.") {
    super(message);
    this.name = "ConflictError";
  }
}

export class ValidationFailedError extends Error {
  fields?: Record<string, string>;
  constructor(message: string, fields?: Record<string, string>) {
    super(message);
    this.name = "ValidationFailedError";
    this.fields = fields;
  }
}
