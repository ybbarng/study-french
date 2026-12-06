// 간단한 In-Memory Rate Limiting
// 서버리스 환경에서는 인스턴스 재시작 시 리셋됨
// 틀린 시도만 센다. 확인(checkRateLimit)은 횟수를 바꾸지 않는다.

interface AttemptRecord {
  count: number;
  resetAt: number;
}

const attempts = new Map<string, AttemptRecord>();

// 같은 집 Wi-Fi 의 폰·PC 가 한 IP 로 함께 세어지므로 넉넉하게 둔다(2026-12-06 사용자)
const MAX_ATTEMPTS = 20; // 최대 실패 횟수
const WINDOW_MS = 15 * 60 * 1000; // 15분 (첫 실패부터)

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds?: number;
}

function currentRecord(ip: string, now: number): AttemptRecord | undefined {
  const record = attempts.get(ip);
  if (record && now > record.resetAt) {
    attempts.delete(ip);
    return undefined;
  }
  return record;
}

// 이 IP 가 지금 시도해도 되는지 본다. 횟수는 바꾸지 않는다.
export function checkRateLimit(ip: string): RateLimitResult {
  const now = Date.now();
  const record = currentRecord(ip, now);
  const count = record?.count ?? 0;

  if (record && count >= MAX_ATTEMPTS) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil((record.resetAt - now) / 1000),
    };
  }

  return { allowed: true, remaining: MAX_ATTEMPTS - count };
}

// 틀린 시도를 한 번 세고 남은 횟수를 돌려준다.
export function recordFailedAttempt(ip: string): number {
  const now = Date.now();
  const record = currentRecord(ip, now);

  if (!record) {
    attempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return MAX_ATTEMPTS - 1;
  }
  record.count++;
  return Math.max(0, MAX_ATTEMPTS - record.count);
}

export function clearFailedAttempts(ip: string): void {
  attempts.delete(ip);
}

// 메모리 정리 (오래된 기록 삭제)
export function cleanupExpiredRecords(): void {
  const now = Date.now();
  for (const [ip, record] of attempts.entries()) {
    if (now > record.resetAt) {
      attempts.delete(ip);
    }
  }
}
