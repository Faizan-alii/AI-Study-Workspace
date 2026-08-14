import { RateLimiter } from '../rate-limiter';

describe('RateLimiter', () => {
  it('allows requests up to the limit within a window', () => {
    const limiter = new RateLimiter(3, 60_000);
    expect(limiter.check('user-1').allowed).toBe(true);
    expect(limiter.check('user-1').allowed).toBe(true);
    expect(limiter.check('user-1').allowed).toBe(true);
  });

  it('blocks requests once the limit is exceeded', () => {
    const limiter = new RateLimiter(2, 60_000);
    limiter.check('user-1');
    limiter.check('user-1');
    const result = limiter.check('user-1');
    expect(result.allowed).toBe(false);
    expect(result.retryAfterMs).toBeGreaterThan(0);
  });

  it('tracks separate windows per key', () => {
    const limiter = new RateLimiter(1, 60_000);
    expect(limiter.check('user-1').allowed).toBe(true);
    expect(limiter.check('user-2').allowed).toBe(true);
    expect(limiter.check('user-1').allowed).toBe(false);
  });

  it('resets the window after it expires', () => {
    jest.useFakeTimers().setSystemTime(0);
    const limiter = new RateLimiter(1, 1000);
    expect(limiter.check('user-1').allowed).toBe(true);
    expect(limiter.check('user-1').allowed).toBe(false);

    jest.setSystemTime(1500);
    expect(limiter.check('user-1').allowed).toBe(true);
    jest.useRealTimers();
  });
});
