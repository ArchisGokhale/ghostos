export class GhostOSError extends Error {
  public readonly code: string;
  public readonly details?: unknown;

  constructor(code: string, message: string, details?: unknown) {
    super(message);
    this.name = "GhostOSError";
    this.code = code;
    this.details = details;
  }
}

export class ValidationError extends GhostOSError {
  constructor(message: string, details?: unknown) {
    super("VALIDATION_ERROR", message, details);
    this.name = "ValidationError";
  }
}

export class TimeoutError extends GhostOSError {
  constructor(message: string, details?: unknown) {
    super("TIMEOUT_ERROR", message, details);
    this.name = "TimeoutError";
  }
}

export class RetryExhaustedError extends GhostOSError {
  constructor(message: string, details?: unknown) {
    super("RETRY_EXHAUSTED", message, details);
    this.name = "RetryExhaustedError";
  }
}

export class ExecutionError extends GhostOSError {
  constructor(message: string, details?: unknown) {
    super("EXECUTION_ERROR", message, details);
    this.name = "ExecutionError";
  }
}
