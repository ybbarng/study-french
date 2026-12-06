import type { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// 환경변수 모킹을 위해 auth 모듈을 동적으로 import
describe("auth", () => {
  const createMockRequest = (password?: string, ip?: string): NextRequest => {
    const headers = new Headers();
    if (password) {
      headers.set("x-admin-password", password);
    }
    if (ip) {
      headers.set("x-forwarded-for", ip);
    }
    return {
      headers,
    } as unknown as NextRequest;
  };

  describe("verifyPasswordWithRateLimit", () => {
    beforeEach(() => {
      vi.resetModules();
    });

    afterEach(() => {
      vi.unstubAllEnvs();
    });

    it("should return 503 when ADMIN_PASSWORD is not set", async () => {
      vi.stubEnv("ADMIN_PASSWORD", "");

      const { verifyPasswordWithRateLimit } = await import("../src/lib/auth");
      const request = createMockRequest("any-password", "192.168.2.1");

      const result = verifyPasswordWithRateLimit(request);

      expect(result.success).toBe(false);
      if (!result.success) {
        const json = await result.response.json();
        expect(result.response.status).toBe(503);
        expect(json.error).toContain("ADMIN_PASSWORD");
      }
    });

    it("should return success when password matches", async () => {
      vi.stubEnv("ADMIN_PASSWORD", "correct-password");

      const { verifyPasswordWithRateLimit } = await import("../src/lib/auth");
      const request = createMockRequest("correct-password", "192.168.2.2");

      const result = verifyPasswordWithRateLimit(request);

      expect(result.success).toBe(true);
    });

    it("should return 401 when password is incorrect", async () => {
      vi.stubEnv("ADMIN_PASSWORD", "correct-password");

      const { verifyPasswordWithRateLimit } = await import("../src/lib/auth");
      const request = createMockRequest("wrong-password", "192.168.2.3");

      const result = verifyPasswordWithRateLimit(request);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.response.status).toBe(401);
      }
    });

    it("should return 401 when no password provided", async () => {
      vi.stubEnv("ADMIN_PASSWORD", "correct-password");

      const { verifyPasswordWithRateLimit } = await import("../src/lib/auth");
      const request = createMockRequest(undefined, "192.168.2.4");

      const result = verifyPasswordWithRateLimit(request);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.response.status).toBe(401);
      }
    });

    it("should return 429 after too many failed attempts", async () => {
      vi.stubEnv("ADMIN_PASSWORD", "correct-password");

      const { verifyPasswordWithRateLimit } = await import("../src/lib/auth");
      const ip = "192.168.2.5";

      // 20번 실패
      for (let i = 0; i < 20; i++) {
        const request = createMockRequest("wrong", ip);
        verifyPasswordWithRateLimit(request);
      }

      // 21번째 시도
      const request = createMockRequest("wrong", ip);
      const result = verifyPasswordWithRateLimit(request);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.response.status).toBe(429);
        const json = await result.response.json();
        expect(json.error).toContain("Trop de tentatives");
      }
    });

    it("틀린 암호의 401 메시지에 남은 횟수를 알리지 않는다", async () => {
      vi.stubEnv("ADMIN_PASSWORD", "correct-password");

      const { verifyPasswordWithRateLimit } = await import("../src/lib/auth");
      const request = createMockRequest("wrong", "192.168.2.6");

      const result = verifyPasswordWithRateLimit(request);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.response.status).toBe(401);
        expect(await result.response.json()).toEqual({ error: "Mot de passe incorrect." });
      }
    });
  });

  describe("verifyPasswordWithRateLimit 의 시도 횟수", () => {
    let verifyPasswordWithRateLimit: typeof import("../src/lib/auth").verifyPasswordWithRateLimit;
    beforeEach(async () => {
      vi.resetModules();
      vi.stubEnv("ADMIN_PASSWORD", "correct-password");
      ({ verifyPasswordWithRateLimit } = await import("../src/lib/auth"));
    });

    afterEach(() => {
      vi.unstubAllEnvs();
    });

    const errorOf = async (result: { success: boolean; response?: Response }) =>
      result.success ? "success" : (await (result.response as Response).json()).error;

    const failTimes = async (n: number, ip: string) => {
      const messages = [];
      for (let i = 0; i < n; i++) {
        messages.push(await errorOf(verifyPasswordWithRateLimit(createMockRequest("wrong", ip))));
      }
      return messages;
    };

    it("스무 번 틀릴 때까지는 401, 스물한 번째부터 429 를 준다", async () => {
      const messages = await failTimes(21, "192.168.3.1");
      expect(messages.slice(0, 20)).toEqual(Array(20).fill("Mot de passe incorrect."));
      expect(messages[20]).toBe("Trop de tentatives. Réessayez dans 15 minute(s).");
    });

    it("맞는 암호를 넣으면 실패 횟수를 지워 다시 스무 번까지 틀릴 수 있다", async () => {
      const ip = "192.168.3.2";
      await failTimes(19, ip);
      expect(verifyPasswordWithRateLimit(createMockRequest("correct-password", ip)).success).toBe(
        true
      );
      const messages = await failTimes(21, ip);
      expect(messages[19]).toBe("Mot de passe incorrect.");
      expect(messages[20]).toBe("Trop de tentatives. Réessayez dans 15 minute(s).");
    });

    it("맞는 암호로 여러 번 요청해도 막히지 않는다", async () => {
      const results = [];
      for (let i = 0; i < 7; i++) {
        results.push(
          verifyPasswordWithRateLimit(createMockRequest("correct-password", "192.168.3.3")).success
        );
      }
      expect(results).toEqual([true, true, true, true, true, true, true]);
    });
  });

  describe("verifyPassword (legacy)", () => {
    beforeEach(() => {
      vi.resetModules();
    });

    afterEach(() => {
      vi.unstubAllEnvs();
    });

    it("should return false when ADMIN_PASSWORD is not set", async () => {
      vi.stubEnv("ADMIN_PASSWORD", "");

      const { verifyPassword } = await import("../src/lib/auth");
      const request = createMockRequest("any-password");

      expect(verifyPassword(request)).toBe(false);
    });

    it("should return true when password matches", async () => {
      vi.stubEnv("ADMIN_PASSWORD", "test-password");

      const { verifyPassword } = await import("../src/lib/auth");
      const request = createMockRequest("test-password");

      expect(verifyPassword(request)).toBe(true);
    });

    it("should return false when password is incorrect", async () => {
      vi.stubEnv("ADMIN_PASSWORD", "test-password");

      const { verifyPassword } = await import("../src/lib/auth");
      const request = createMockRequest("wrong-password");

      expect(verifyPassword(request)).toBe(false);
    });
  });
});
