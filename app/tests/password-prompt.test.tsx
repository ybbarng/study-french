/**
 * @vitest-environment jsdom
 */
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import PasswordPrompt from "@/components/PasswordPrompt";
import { fetchWithAuth } from "@/lib/password";

const STORAGE_KEY = "ftf-admin-password";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("헤더 자물쇠와 저장된 암호", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  async function submitPassword(value: string) {
    fireEvent.click(screen.getByTitle("Entrer le mot de passe"));
    fireEvent.change(screen.getByPlaceholderText("Mot de passe"), { target: { value } });
    await act(async () => {
      fireEvent.click(screen.getByTitle("Valider"));
    });
  }

  describe("PasswordPrompt", () => {
    it("서버가 맞다고 하면 암호를 저장하고 열린 자물쇠를 보인다", async () => {
      fetchMock.mockResolvedValue(json({ ok: true }));
      render(<PasswordPrompt />);
      await submitPassword("pw-correct");

      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe("/api/auth/check");
      expect(new Headers(init.headers).get("x-admin-password")).toBe("pw-correct");
      expect(localStorage.getItem(STORAGE_KEY)).toBe("pw-correct");
      expect(screen.getByTitle("Se déconnecter")).toBeInTheDocument();
    });

    it("눈 단추를 누르면 넣은 암호가 보이고 다시 누르면 가려진다", () => {
      render(<PasswordPrompt />);
      fireEvent.click(screen.getByTitle("Entrer le mot de passe"));
      const input = screen.getByPlaceholderText("Mot de passe");
      expect(input).toHaveAttribute("type", "password");

      fireEvent.click(screen.getByTitle("Afficher le mot de passe"));
      expect(input).toHaveAttribute("type", "text");

      fireEvent.click(screen.getByTitle("Masquer le mot de passe"));
      expect(input).toHaveAttribute("type", "password");
    });

    it("틀린 암호면 저장하지 않고 서버 메시지를 입력 칸 옆에 보인다", async () => {
      fetchMock.mockResolvedValue(json({ error: "Mot de passe incorrect." }, 401));
      render(<PasswordPrompt />);
      await submitPassword("pw-wrong");

      expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
      expect(screen.getByRole("alert")).toHaveTextContent("Mot de passe incorrect.");
      expect(screen.getByPlaceholderText("Mot de passe")).toBeInTheDocument();
    });

    it("서버에 암호가 설정되지 않았으면(503) 저장하지 않고 서버 메시지를 보인다", async () => {
      fetchMock.mockResolvedValue(
        json({ error: "ADMIN_PASSWORD non configuré sur le serveur." }, 503)
      );
      render(<PasswordPrompt />);
      await submitPassword("pw-correct");

      expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
      expect(screen.getByRole("alert")).toHaveTextContent(
        "ADMIN_PASSWORD non configuré sur le serveur."
      );
    });

    it("서버에 닿지 못하면 저장하지 않고 알린다", async () => {
      fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
      render(<PasswordPrompt />);
      await submitPassword("pw-correct");

      expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
      expect(screen.getByRole("alert")).toHaveTextContent("Serveur injoignable");
    });

    it("확인하는 동안 제출 단추를 막는다", async () => {
      let answer: (res: Response) => void = () => {};
      fetchMock.mockReturnValue(
        new Promise<Response>((resolve) => {
          answer = resolve;
        })
      );
      render(<PasswordPrompt />);
      await submitPassword("pw-correct");

      expect(screen.getByTitle("Valider")).toBeDisabled();
      await act(async () => answer(json({ ok: true })));
      expect(screen.getByTitle("Se déconnecter")).toBeInTheDocument();
    });
  });

  describe("fetchWithAuth", () => {
    it("저장된 암호로 보낸 쓰기가 401 이면 암호를 지우고 자물쇠를 다시 잠근다", async () => {
      localStorage.setItem(STORAGE_KEY, "pw-old");
      render(<PasswordPrompt />);
      expect(screen.getByTitle("Se déconnecter")).toBeInTheDocument();

      fetchMock.mockResolvedValue(json({ error: "Mot de passe incorrect" }, 401));
      await act(async () => {
        await fetchWithAuth("/api/expressions/practice-setting", { method: "POST" });
      });

      expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
      expect(screen.getByTitle("Entrer le mot de passe")).toBeInTheDocument();
    });

    it("503 은 암호가 틀렸다는 뜻이 아니라 저장된 암호를 남긴다", async () => {
      localStorage.setItem(STORAGE_KEY, "pw-old");
      fetchMock.mockResolvedValue(json({ error: "ADMIN_PASSWORD non configuré" }, 503));
      await fetchWithAuth("/api/expressions/practice-setting", { method: "POST" });
      expect(localStorage.getItem(STORAGE_KEY)).toBe("pw-old");
    });

    it("기다리는 사이 새 암호를 넣었으면 401 이 와도 새 암호는 남긴다", async () => {
      localStorage.setItem(STORAGE_KEY, "pw-old");
      fetchMock.mockImplementation(async () => {
        localStorage.setItem(STORAGE_KEY, "pw-new");
        return json({ error: "Mot de passe incorrect" }, 401);
      });
      await fetchWithAuth("/api/expressions/practice-setting", { method: "POST" });
      expect(localStorage.getItem(STORAGE_KEY)).toBe("pw-new");
    });
  });
});
