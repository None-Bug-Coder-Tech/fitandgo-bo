export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details: unknown;

  constructor(
    code: string,
    message: string,
    status = 500,
    details?: unknown
  ) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.details = details;
  }

  static network(err: unknown): ApiError {
    const detail = err instanceof Error ? err.message : "Network error";
    return new ApiError(
      "NETWORK_ERROR",
      `Cannot reach backoffice API (${detail}). Use http://localhost:3000 (not 127.0.0.1). Org :8085 is separate and unused here.`,
      0
    );
  }

  static fromResponse(status: number, json: unknown): ApiError {
    if (json && typeof json === "object") {
      const obj = json as Record<string, unknown>;
      const code =
        typeof obj.code === "string" ? obj.code : `HTTP_${status}`;
      const message =
        typeof obj.message === "string"
          ? obj.message
          : `Request failed with status ${status}`;
      return new ApiError(code, message, status, json);
    }
    if (status === 401) {
      return new ApiError(
        "UNAUTHORIZED",
        "API returned 401. If the backoffice server still enforces HTTP Basic Auth, disable it and use Bearer JWT only (see integration guide).",
        401,
        json
      );
    }
    return new ApiError(
      `HTTP_${status}`,
      `Request failed with status ${status}`,
      status
    );
  }
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "Something went wrong";
}
