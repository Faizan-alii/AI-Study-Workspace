import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RateLimiter } from '../utils/rate-limiter';

export interface RateLimitOptions {
  /** Bucket name, e.g. "chat" - keeps limiters independent per feature */
  name: string;
  limit: number;
  windowMs: number;
}

export const RATE_LIMIT_KEY = 'rate_limit_options';
export const RateLimit = (options: RateLimitOptions) => SetMetadata(RATE_LIMIT_KEY, options);

/**
 * Applies a simple in-memory, per-IP, fixed-window rate limit to any route
 * decorated with @RateLimit(). Limiters are created lazily and cached by
 * bucket name so multiple routes can share configuration.
 */
@Injectable()
export class RateLimitGuard implements CanActivate {
  private limiters = new Map<string, RateLimiter>();

  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const options = this.reflector.get<RateLimitOptions>(RATE_LIMIT_KEY, context.getHandler());
    if (!options) return true;

    const request = context.switchToHttp().getRequest();
    const clientKey = (request.ip ?? 'unknown') + ':' + options.name;

    let limiter = this.limiters.get(options.name);
    if (!limiter) {
      limiter = new RateLimiter(options.limit, options.windowMs);
      this.limiters.set(options.name, limiter);
    }

    const result = limiter.check(clientKey);
    if (!result.allowed) {
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          message: `You're sending requests too quickly. Please wait ${Math.ceil(
            result.retryAfterMs / 1000,
          )}s and try again.`,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    return true;
  }
}
