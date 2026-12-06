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

      // 5번 실패
      for (let i = 0; i < 5; i++) {
        const request = createMockRequest("wrong", ip);
        verifyPasswordWithRateLimit(request);
      }

      // 6번째 시도
      const request = createMockRequest("wrong", ip);
      const result = verifyPasswordWithRateLimit(request);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.response.status).toBe(429);
        const json = await result.response.json();
        expect(json.error).toContain("Trop de tentatives");
      }
    });

    it("should show remaining attempts on failed login", async () => {
      vi.stubEnv("ADMIN_PASSWORD", "correct-password");

      const { verifyPasswordWithRateLimit } = await import("../src/lib/auth");
      const request = createMockRequest("wrong", "192.168.2.6");

      const result = verifyPasswordWithRateLimit(request);

      expect(result.success).toBe(false);
      if (!result.success) {
        const json = await result.response.json();
        expect(json.error).toContain("tentative");
      }
    });
  });

  describe("verifyPasswordWithRateLimit 의 시도 횟수", () => {
    beforeEach(() => {
      vi.resetModules();
      vi.stubEnv("ADMIN_PASSWORD", "correct-password");
    });

    afterEach(() => {
      vi.unstubAllEnvs();
    });

    const errorOf = async (result: { success: boolean; response?: Response }) =>
      result.success ? "success" : (await (result.response as Response).json()).error;

    it("틀릴 때마다 남은 횟수가 하나씩 줄고 다섯 번 틀린 뒤 429 를 준다", async () => {
      const { verifyPasswordWithRateLimit } = await import("../src/lib/auth");
      const ip = "192.168.3.1";
      const messages = [];
      for (let i = 0; i < 6; i++) {
        messages.push(await errorOf(verifyPasswordWithRateLimit(createMockRequest("wrong", ip))));
      }
      expect(messages).toEqual([
        "Mot de passe incorrect. 4 tentative(s) restante(s).",
        "Mot de passe incorrect. 3 tentative(s) restante(s).",
        "Mot de passe incorrect. 2 tentative(s) restante(s).",
        "Mot de passe incorrect. 1 tentative(s) restante(s).",
        "Mot de passe incorrect. 0 tentative(s) restante(s).",
        "Trop de tentatives. Réessayez dans 15 minute(s).",
      ]);
    });

    it("맞는 암호를 넣으면 실패 횟수를 지워 다음 실패의 남은 횟수가 다시 4 다", async () => {
      const { verifyPasswordWithRateLimit } = await import("../src/lib/auth");
      const ip = "192.168.3.2";
      verifyPasswordWithRateLimit(createMockRequest("wrong", ip));
      verifyPasswordWithRateLimit(createMockRequest("wrong", ip));
      expect(verifyPasswordWithRateLimit(createMockRequest("correct-password", ip)).success).toBe(
        true
      );
      expect(await errorOf(verifyPasswordWithRateLimit(createMockRequest("wrong", ip)))).toBe(
        "Mot de passe incorrect. 4 tentative(s) restante(s)."
      );
    });

    it("맞는 암호로 여러 번 요청해도 막히지 않는다", async () => {
      const { verifyPasswordWithRateLimit } = await import("../src/lib/auth");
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
