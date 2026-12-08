import type { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// ADMIN_PASSWORD 는 auth 모듈을 불러올 때 읽으므로 테스트마다 새로 불러온다
describe("auth", () => {
  const createMockRequest = (password?: string, ip = "192.168.0.10"): NextRequest => {
    const headers = new Headers({ "x-forwarded-for": ip });
    if (password) headers.set("x-admin-password", password);
    return { headers } as unknown as NextRequest;
  };

  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe("verifyAdminPassword", () => {
    const load = async (password: string) => {
      vi.stubEnv("ADMIN_PASSWORD", password);
      return (await import("../src/lib/auth")).verifyAdminPassword;
    };

    it("서버에 암호가 설정되지 않았으면 503 을 준다", async () => {
      const verify = await load("");
      const result = verify(createMockRequest("any-password"));

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.response.status).toBe(503);
        expect((await result.response.json()).error).toContain("ADMIN_PASSWORD");
      }
    });

    it("맞는 암호면 통과시킨다", async () => {
      const verify = await load("correct-password");
      expect(verify(createMockRequest("correct-password")).success).toBe(true);
    });

    it("틀린 암호면 남은 횟수 없이 401 을 준다", async () => {
      const verify = await load("correct-password");
      const result = verify(createMockRequest("wrong-password"));

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.response.status).toBe(401);
        expect(await result.response.json()).toEqual({ error: "Mot de passe incorrect." });
      }
    });

    it("암호 헤더가 없으면 401 을 준다", async () => {
      const verify = await load("correct-password");
      const result = verify(createMockRequest(undefined));

      expect(result.success).toBe(false);
      if (!result.success) expect(result.response.status).toBe(401);
    });

    it("같은 IP 에서 여러 번 틀린 뒤에도 맞는 암호는 통과한다", async () => {
      const verify = await load("correct-password");
      const statuses = [];
      for (let i = 0; i < 30; i++) {
        const result = verify(createMockRequest("wrong", "192.168.0.20"));
        statuses.push(result.success ? 200 : result.response.status);
      }

      expect(statuses).toEqual(Array(30).fill(401));
      expect(verify(createMockRequest("correct-password", "192.168.0.20")).success).toBe(true);
    });
  });

  describe("verifyPassword (legacy)", () => {
    it("서버에 암호가 설정되지 않았으면 false", async () => {
      vi.stubEnv("ADMIN_PASSWORD", "");
      const { verifyPassword } = await import("../src/lib/auth");
      expect(verifyPassword(createMockRequest("any-password"))).toBe(false);
    });

    it("맞는 암호면 true", async () => {
      vi.stubEnv("ADMIN_PASSWORD", "test-password");
      const { verifyPassword } = await import("../src/lib/auth");
      expect(verifyPassword(createMockRequest("test-password"))).toBe(true);
    });

    it("틀린 암호면 false", async () => {
      vi.stubEnv("ADMIN_PASSWORD", "test-password");
      const { verifyPassword } = await import("../src/lib/auth");
      expect(verifyPassword(createMockRequest("wrong-password"))).toBe(false);
    });
  });
});
