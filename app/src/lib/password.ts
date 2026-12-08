// 클라이언트 측 암호 관리

const STORAGE_KEY = "ftf-admin-password";

// 저장된 암호가 생기거나 지워지면 같은 창에 알린다(헤더 자물쇠가 듣는다).
// 다른 탭의 변경은 브라우저의 storage 이벤트로 온다.
export const AUTH_CHANGE_EVENT = "ftf-auth-change";

export const AUTH_CHECK_URL = "/api/auth/check";

function notifyAuthChange(): void {
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

export function getStoredPassword(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(STORAGE_KEY);
}

export function setStoredPassword(password: string): void {
  localStorage.setItem(STORAGE_KEY, password);
  notifyAuthChange();
}

export function clearStoredPassword(): void {
  localStorage.removeItem(STORAGE_KEY);
  notifyAuthChange();
}

export function isPasswordStorageEvent(event: StorageEvent): boolean {
  return event.key === STORAGE_KEY || event.key === null;
}

export type PasswordCheckResult = { ok: true } | { ok: false; message: string };

// 암호가 맞는지 서버에 묻는다. 저장은 하지 않는다.
// 틀림·미설정이면 서버 메시지(프랑스어)를 그대로 돌려준다.
export async function checkPassword(password: string): Promise<PasswordCheckResult> {
  let res: Response;
  try {
    res = await fetch(AUTH_CHECK_URL, {
      method: "POST",
      headers: { "x-admin-password": password },
    });
  } catch {
    return { ok: false, message: "Serveur injoignable. Vérifiez la connexion et réessayez." };
  }
  if (res.ok) return { ok: true };
  const body = (await res.json().catch(() => ({}))) as { error?: string };
  return { ok: false, message: body.error ?? `Erreur ${res.status}` };
}

// 암호 헤더가 포함된 fetch wrapper.
// 저장된 암호로 보낸 요청이 401 이면 그 암호는 틀린 것이라 지운다(자물쇠가 다시 잠긴다).
// 401 은 암호 검사에서만 나온다(src/lib/auth.ts). 503 같은 다른 응답은 암호가 틀렸다는 뜻이 아니라 두고 간다.
export async function fetchWithAuth(url: string, options: RequestInit = {}): Promise<Response> {
  const password = getStoredPassword();

  const headers = new Headers(options.headers);
  if (password) {
    headers.set("x-admin-password", password);
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  // 기다리는 사이 새 암호를 넣었으면 그것은 지우지 않는다
  if (res.status === 401 && password && getStoredPassword() === password) {
    clearStoredPassword();
  }
  return res;
}
