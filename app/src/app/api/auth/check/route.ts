import { type NextRequest, NextResponse } from "next/server";
import { verifyPasswordWithRateLimit } from "@/lib/auth";

// 헤더 자물쇠에서 넣은 암호가 맞는지만 본다. 아무것도 저장하지 않는다.
// 쓰기 API 와 같은 verifyPasswordWithRateLimit 를 써서 같은 시도 제한을 받는다
// (200 맞음, 401 틀림 + 남은 횟수, 429 제한, 503 미설정)
export function POST(request: NextRequest) {
  const auth = verifyPasswordWithRateLimit(request);
  if (!auth.success) {
    return auth.response;
  }
  return NextResponse.json({ ok: true });
}
