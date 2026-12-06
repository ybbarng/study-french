import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// 시도 기록은 모듈 안 Map 에 있으므로 테스트마다 모듈을 새로 불러 상태를 나누지 않는다.
const load = () => import("../src/lib/rate-limit");

const WINDOW_MS = 15 * 60 * 1000;

describe("rate-limit", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-06T09:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("처음 보는 IP 는 허용하고 남은 횟수는 20 이다", async () => {
    const { checkRateLimit } = await load();
    expect(checkRateLimit("10.0.0.1")).toEqual({ allowed: true, remaining: 20 });
  });

  it("확인만 해서는 남은 횟수가 줄지 않는다", async () => {
    const { checkRateLimit } = await load();
    checkRateLimit("10.0.0.1");
    checkRateLimit("10.0.0.1");
    expect(checkRateLimit("10.0.0.1")).toEqual({ allowed: true, remaining: 20 });
  });

  it("한 번 틀리면 남은 횟수는 19 다", async () => {
    const { checkRateLimit, recordFailedAttempt } = await load();
    checkRateLimit("10.0.0.1");
    expect(recordFailedAttempt("10.0.0.1")).toBe(19);
    expect(checkRateLimit("10.0.0.1")).toEqual({ allowed: true, remaining: 19 });
  });

  it("열아홉 번 틀려도 아직 허용한다", async () => {
    const { checkRateLimit, recordFailedAttempt } = await load();
    for (let i = 0; i < 19; i++) recordFailedAttempt("10.0.0.1");
    expect(checkRateLimit("10.0.0.1")).toEqual({ allowed: true, remaining: 1 });
  });

  it("스무 번 틀리면 다음 시도는 막고 15분 뒤에 다시 하라고 알려 준다", async () => {
    const { checkRateLimit, recordFailedAttempt } = await load();
    const remaining = [];
    for (let i = 0; i < 20; i++) {
      checkRateLimit("10.0.0.1");
      remaining.push(recordFailedAttempt("10.0.0.1"));
    }
    expect(remaining.slice(-3)).toEqual([2, 1, 0]);
    expect(checkRateLimit("10.0.0.1")).toEqual({
      allowed: false,
      remaining: 0,
      retryAfterSeconds: 900,
    });
  });

  it("IP 마다 따로 센다", async () => {
    const { checkRateLimit, recordFailedAttempt } = await load();
    for (let i = 0; i < 20; i++) recordFailedAttempt("10.0.0.1");
    expect(checkRateLimit("10.0.0.1").allowed).toBe(false);
    expect(checkRateLimit("10.0.0.2")).toEqual({ allowed: true, remaining: 20 });
  });

  it("성공해서 기록을 지우면 처음부터 다시 센다", async () => {
    const { checkRateLimit, clearFailedAttempts, recordFailedAttempt } = await load();
    recordFailedAttempt("10.0.0.1");
    recordFailedAttempt("10.0.0.1");
    clearFailedAttempts("10.0.0.1");
    expect(checkRateLimit("10.0.0.1")).toEqual({ allowed: true, remaining: 20 });
    expect(recordFailedAttempt("10.0.0.1")).toBe(19);
  });

  it("첫 실패에서 15분이 지나면 다시 허용하고 처음부터 센다", async () => {
    const { checkRateLimit, recordFailedAttempt } = await load();
    for (let i = 0; i < 20; i++) recordFailedAttempt("10.0.0.1");
    vi.advanceTimersByTime(WINDOW_MS + 1000);
    expect(checkRateLimit("10.0.0.1")).toEqual({ allowed: true, remaining: 20 });
    expect(recordFailedAttempt("10.0.0.1")).toBe(19);
  });

  it("cleanupExpiredRecords 는 기간이 지난 기록만 지운다", async () => {
    const { checkRateLimit, cleanupExpiredRecords, recordFailedAttempt } = await load();
    recordFailedAttempt("10.0.0.1");
    vi.advanceTimersByTime(WINDOW_MS + 1000);
    recordFailedAttempt("10.0.0.2");
    cleanupExpiredRecords();
    expect(checkRateLimit("10.0.0.1").remaining).toBe(20);
    expect(checkRateLimit("10.0.0.2").remaining).toBe(19);
  });
});
