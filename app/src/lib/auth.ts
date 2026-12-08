import { type NextRequest, NextResponse } from "next/server";

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

export type AuthResult = { success: true } | { success: false; response: NextResponse };

// 틀린 시도 횟수는 세지 않는다(2026-12-08 사용자). 암호가 길어 넣어 보기로는 맞힐 수 없고,
// IP 로 세면 같은 집 Wi-Fi 의 폰·PC 가 함께 막힌다. 암호를 짧게 줄이면 다시 생각한다.
export function verifyAdminPassword(request: NextRequest): AuthResult {
  // 암호가 설정되지 않으면 수정 차단
  if (!ADMIN_PASSWORD) {
    return { success: false, response: passwordNotConfiguredResponse() };
  }

  const password = request.headers.get("x-admin-password");
  if (password !== ADMIN_PASSWORD) {
    return { success: false, response: unauthorizedResponse() };
  }

  return { success: true };
}

// 기존 함수 유지 (하위 호환성)
export function verifyPassword(request: NextRequest): boolean {
  if (!ADMIN_PASSWORD) {
    return false; // 암호 미설정 시 수정 차단
  }
  const password = request.headers.get("x-admin-password");
  return password === ADMIN_PASSWORD;
}

export function passwordNotConfiguredResponse() {
  return NextResponse.json(
    { error: "ADMIN_PASSWORD non configuré sur le serveur. Contactez l'administrateur." },
    { status: 503 }
  );
}

export function unauthorizedResponse() {
  return NextResponse.json({ error: "Mot de passe incorrect." }, { status: 401 });
}
