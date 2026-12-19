import { httpError } from './errorHandler.js';
import { menuPassword } from '../utils/time.js';

/**
 * Guards menu edits with the daily password, sent as "Authorization: Bearer YYYYMMDD".
 * Separate from ADMIN_KEY, which protects the dev agent.
 * 5 failures per IP per 15 min → 429.
 */
const WINDOW_MS = 15 * 60_000;
const MAX_FAILS = 5;
const fails = new Map(); // ip → { count, resetAt }

export function requireMenuPassword(req, _res, next) {
  const now = Date.now();
  let f = fails.get(req.ip);
  if (f && now > f.resetAt) {
    fails.delete(req.ip);
    f = undefined;
  }
  if (f && f.count >= MAX_FAILS) return next(httpError('Too many wrong passwords. Try again later.', 429));

  const sent = (req.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (sent !== menuPassword(now)) {
    if (f) f.count += 1;
    else fails.set(req.ip, { count: 1, resetAt: now + WINDOW_MS });
    return next(httpError('Wrong password', 401));
  }
  next();
}
