import type { ErrorRequestHandler, RequestHandler } from 'express';
import { logger } from 'firebase-functions';
import { ZodError } from 'zod';

/** Every error leaves the API as { error: { code, message, details? } } (docs/API-CONTRACT.md). */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const notFound: RequestHandler = (req, _res, next) => {
  next(new ApiError(404, 'NOT_FOUND', `No route for ${req.method} ${req.path}`));
};

export function zodDetails(error: ZodError) {
  return error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
}

export const errorHandler: ErrorRequestHandler = (err: unknown, req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid request', details: zodDetails(err) } });
    return;
  }
  if (err instanceof ApiError) {
    res
      .status(err.status)
      .json({ error: { code: err.code, message: err.message, ...(err.details !== undefined ? { details: err.details } : {}) } });
    return;
  }
  // Body-parser errors (malformed JSON, payload too large) carry a status.
  const status = (err as { status?: number; type?: string }).status;
  if (status && status >= 400 && status < 500) {
    const code = (err as { type?: string }).type === 'entity.too.large' ? 'PAYLOAD_TOO_LARGE' : 'INVALID_JSON';
    res.status(status).json({ error: { code, message: 'Invalid request body' } });
    return;
  }
  // Unknown failure: log the details server side, never send internals to the client.
  logger.error('Unhandled API error', {
    path: req.path,
    method: req.method,
    error: err instanceof Error ? err.stack : String(err),
  });
  res.status(500).json({ error: { code: 'INTERNAL', message: 'Internal server error' } });
};
