import type { Request, RequestHandler, Response } from 'express';
import { ApiError } from './errors';

/**
 * Fixed-window rate limit per client IP, kept in the memory of one function instance.
 * It slows down scripted abuse of endpoints that create accounts or send messages; Firebase Auth
 * applies its own protection to sign-in. Instances do not share counters (documented trade-off).
 */
export function rateLimit({
  windowMs,
  max,
  name,
  key = (req) => req.ip ?? 'unknown',
}: {
  windowMs: number;
  max: number;
  name: string;
  /** What to count by: the client IP by default, the signed-in uid for account actions. */
  key?: (req: Request, res: Response) => string;
}): RequestHandler {
  const hits = new Map<string, { count: number; resetAt: number }>();
  return (req, res, next) => {
    const now = Date.now();
    const id = `${name}:${key(req, res)}`;
    let entry = hits.get(id);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(id, entry);
      if (hits.size > 10_000) for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
    }
    entry.count++;
    if (entry.count > max) {
      res.set('Retry-After', String(Math.ceil((entry.resetAt - now) / 1000)));
      return next(new ApiError(429, 'RATE_LIMITED', 'Too many requests, try again later'));
    }
    next();
  };
}
