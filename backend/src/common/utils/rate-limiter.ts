/**
 * A minimal fixed-window, in-memory rate limiter.
 *
 * Not distributed (fine - single process, no Redis per spec). Each named
 * bucket (e.g. "chat", "quiz") gets its own limit/window; the caller key
 * is usually a client id or IP.
 */
interface Window {
  count: number;
  resetAt: number;
}

export class RateLimiter {
  private windows = new Map<string, Window>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
  ) {}

  /** Returns { allowed, remaining, retryAfterMs } */
  check(key: string): { allowed: boolean; remaining: number; retryAfterMs: number } {
    const now = Date.now();
    const existing = this.windows.get(key);

    if (!existing || existing.resetAt <= now) {
      this.windows.set(key, { count: 1, resetAt: now + this.windowMs });
      return { allowed: true, remaining: this.limit - 1, retryAfterMs: 0 };
    }

    if (existing.count < this.limit) {
      existing.count += 1;
      return { allowed: true, remaining: this.limit - existing.count, retryAfterMs: 0 };
    }

    return { allowed: false, remaining: 0, retryAfterMs: existing.resetAt - now };
  }
}
