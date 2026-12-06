"use client";

import { Eye, EyeOff, KeyRound, Loader2, Lock, Unlock } from "lucide-react";
import { useEffect, useState } from "react";
import {
  AUTH_CHANGE_EVENT,
  checkPassword,
  clearStoredPassword,
  getStoredPassword,
  isPasswordStorageEvent,
  setStoredPassword,
} from "@/lib/password";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

// 헤더 자물쇠. 넣은 암호는 서버(/api/auth/check)가 맞다고 할 때만 저장한다.
// 쓰기 요청이 401 을 받아 fetchWithAuth 가 암호를 지우면 AUTH_CHANGE_EVENT 로 다시 잠근다.
export default function PasswordPrompt() {
  const [isOpen, setIsOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // 넣은 암호를 눈 단추로 보이게 한다(오타 확인용). 창을 닫으면 다시 가린다
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const sync = () => setIsAuthenticated(!!getStoredPassword());
    const onStorage = (event: StorageEvent) => {
      if (isPasswordStorageEvent(event)) sync();
    };
    sync();
    window.addEventListener(AUTH_CHANGE_EVENT, sync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, sync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const close = () => {
    setIsOpen(false);
    setPassword("");
    setError(null);
    setShowPassword(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = password.trim();
    if (!value || isChecking) return;
    setIsChecking(true);
    setError(null);
    const result = await checkPassword(value);
    setIsChecking(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setStoredPassword(value);
    setIsAuthenticated(true);
    close();
  };

  const handleLogout = () => {
    clearStoredPassword();
    setIsAuthenticated(false);
  };

  if (isAuthenticated) {
    return (
      <Button
        variant="ghost"
        size="sm"
        onClick={handleLogout}
        className="text-white/80 hover:text-white hover:bg-white/10"
        title="Se déconnecter"
      >
        <Unlock className="h-4 w-4" />
      </Button>
    );
  }

  if (isOpen) {
    return (
      <div className="relative">
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <Input
            type={showPassword ? "text" : "password"}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setError(null);
            }}
            placeholder="Mot de passe"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "password-prompt-error" : undefined}
            className="h-8 w-32 text-sm bg-white/10 border-white/20 text-white placeholder:text-white/50"
            autoFocus
          />
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setShowPassword((v) => !v)}
            className="h-8 px-2 text-white/80 hover:text-white hover:bg-white/10"
            title={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
            aria-pressed={showPassword}
          >
            {showPassword ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
          </Button>
          <Button
            type="submit"
            size="sm"
            variant="secondary"
            className="h-8"
            disabled={isChecking || !password.trim()}
            title="Valider"
          >
            {isChecking ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <KeyRound className="h-3 w-3" />
            )}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={close}
            className="h-8 text-white/80 hover:text-white hover:bg-white/10"
          >
            &times;
          </Button>
        </form>
        {error && (
          <p
            id="password-prompt-error"
            role="alert"
            className="absolute right-0 top-full z-50 mt-2 w-64 rounded-md bg-red-600 px-3 py-2 text-xs text-white shadow-lg"
          >
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => setIsOpen(true)}
      className="text-white/80 hover:text-white hover:bg-white/10"
      title="Entrer le mot de passe"
    >
      <Lock className="h-4 w-4" />
    </Button>
  );
}
