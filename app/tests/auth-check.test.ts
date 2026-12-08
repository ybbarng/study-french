import type { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("/api/auth/check", () => {
  const req = (password?: string, ip = "10.9.0.1"): NextRequest => {
    const headers = new Headers({ "x-forwarded-for": ip });
    if (password) headers.set("x-admin-password", password);
    return { headers } as unknown as NextRequest;
  };

  // ADMIN_PASSWORD 는 auth 모듈을 불러올 때 읽으므로 테스트마다 새로 불러온다
  const load = () => import("../src/app/api/auth/check/route");

  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("ADMIN_PASSWORD", "pw-correct");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("맞는 암호면 200 을 준다", async () => {
    const { POST } = await load();
    const res = POST(req("pw-correct"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  it("틀린 암호면 남은 횟수 없이 401 을 준다", async () => {
    const { POST } = await load();
    const res = POST(req("pw-wrong"));
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Mot de passe incorrect." });
  });

  it("같은 IP 에서 여러 번 틀린 뒤에도 맞는 암호면 200 을 준다", async () => {
    const { POST } = await load();
    for (let i = 0; i < 30; i++) POST(req("pw-wrong", "10.9.0.2"));
    const res = POST(req("pw-correct", "10.9.0.2"));
    expect(res.status).toBe(200);
  });

  it("서버에 암호가 설정되지 않았으면 503 을 준다", async () => {
    vi.stubEnv("ADMIN_PASSWORD", "");
    const { POST } = await load();
    const res = POST(req("pw-correct"));
    expect(res.status).toBe(503);
    expect((await res.json()).error).toContain("ADMIN_PASSWORD non configuré");
  });
});
