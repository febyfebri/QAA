import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const WINDOW_MS = 60_000;
const DEFAULT_LIMIT = 10;
const MAX_TRACKED_CLIENTS = 1_000;

interface Window {
  count: number;
  resetAt: number;
}

@Injectable()
export class AiRateLimitGuard implements CanActivate {
  private readonly windows = new Map<string, Window>();

  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ ip?: string }>();
    const client = request.ip ?? 'unknown';
    const configured = Number(this.config.get<string>('AI_RATE_LIMIT'));
    const limit = Number.isInteger(configured) && configured > 0 ? configured : DEFAULT_LIMIT;
    const now = Date.now();

    if (this.windows.size > MAX_TRACKED_CLIENTS) {
      for (const [key, window] of this.windows) {
        if (window.resetAt <= now) {
          this.windows.delete(key);
        }
      }
    }

    const current = this.windows.get(client);
    if (!current || current.resetAt <= now) {
      this.windows.set(client, { count: 1, resetAt: now + WINDOW_MS });
      return true;
    }

    current.count += 1;
    if (current.count > limit) {
      throw new HttpException(
        'Terlalu banyak permintaan AI; coba lagi nanti',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    return true;
  }
}
