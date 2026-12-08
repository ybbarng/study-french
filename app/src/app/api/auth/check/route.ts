import { type NextRequest, NextResponse } from "next/server";
import { verifyAdminPassword } from "@/lib/auth";

// 헤더 자물쇠에서 넣은 암호가 맞는지만 본다. 아무것도 저장하지 않는다.
// 쓰기 API 와 같은 verifyAdminPassword 를 쓴다 (200 맞음, 401 틀림, 503 미설정)
export function POST(request: NextRequest) {
  const auth = verifyAdminPassword(request);
  if (!auth.success) {
    return auth.response;
  }
  return NextResponse.json({ ok: true });
}
