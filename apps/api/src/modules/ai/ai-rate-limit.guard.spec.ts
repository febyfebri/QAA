import { HttpException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { ExecutionContext } from '@nestjs/common';
import { AiRateLimitGuard } from './ai-rate-limit.guard';

function contextFor(ip: string): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => ({ ip }) }),
  } as unknown as ExecutionContext;
}

function configWith(limit: string): ConfigService {
  return { get: (key: string) => (key === 'AI_RATE_LIMIT' ? limit : undefined) } as unknown as ConfigService;
}

describe('AiRateLimitGuard', () => {
  test('membatasi jumlah permintaan per client per menit', () => {
    const guard = new AiRateLimitGuard(configWith('2'));
    expect(guard.canActivate(contextFor('1.2.3.4'))).toBe(true);
    expect(guard.canActivate(contextFor('1.2.3.4'))).toBe(true);
    expect(() => guard.canActivate(contextFor('1.2.3.4'))).toThrow(HttpException);
    expect(guard.canActivate(contextFor('5.6.7.8'))).toBe(true);
  });
});
