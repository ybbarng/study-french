# 인증 시스템

## 개요

데이터 수정 API는 암호로 보호됩니다. 암호가 올바르게 설정되지 않으면 모든 수정 요청이 차단됩니다.

## 설정

### 환경 변수

`.env` 파일에 `ADMIN_PASSWORD`를 설정합니다:

```bash
ADMIN_PASSWORD=your-secure-password
```

**중요**: 암호가 설정되지 않으면 모든 수정 API가 503 에러를 반환합니다.

## 보호되는 API

| Endpoint | Method | 설명 |
|----------|--------|------|
| `/api/sync` | POST | RFI 데이터 동기화 |
| `/api/progress/[exerciseId]` | POST/PATCH | 학습 진도 저장 |
| `/api/exercises/[id]/refresh` | POST | 개별 연습 새로고침 |
| `/api/shadowing/progress` | POST | 쉐도잉 반복 횟수 저장 |
| `/api/expressions/progress` | POST | 말하기 표현 「익힘」 표시 저장 (읽기 GET 은 암호 없이) |
| `/api/expressions/practice-setting` | POST | 말하기 표현 연습의 「마지막으로 한 세션」 저장 (읽기 GET 은 암호 없이) |
| `/api/delf/attempts` | POST | DELF 모의고사 풀이 저장. 서버가 세트 파일로 다시 채점한다 (읽기 GET 은 암호 없이, 답·쓴 글은 내보내지 않음) |
| `/api/auth/check` | POST | 암호가 맞는지만 확인. 저장하지 않음 (아래 "암호 확인 API") |

## 클라이언트 사용법

### 암호 입력

헤더의 자물쇠 아이콘을 클릭하여 암호를 입력합니다. 제출하면 `POST /api/auth/check`로 맞는지 먼저 묻고, 200일 때만 로컬 스토리지에 저장해 자물쇠를 엽니다(브라우저를 닫아도 유지). 401·429·503이나 네트워크 오류면 저장하지 않고 입력 칸 아래에 서버 메시지를 그대로 보여 줍니다. 확인하는 동안 제출 단추는 막힙니다.

### 암호 확인 API

`POST /api/auth/check`는 `x-admin-password` 헤더의 암호가 맞는지만 보고 아무것도 저장하지 않습니다. 쓰기 API와 같은 `verifyPasswordWithRateLimit`를 써서 같은 시도 제한을 받습니다. 응답은 아래 "응답 코드"와 같고 성공이면 `{ "ok": true }`입니다. 쓰기 API가 이미 맞음·틀림을 드러내므로 새로 새는 정보는 없습니다.

### 인증된 요청

`fetchWithAuth` 함수를 사용하면 저장된 암호가 자동으로 헤더에 포함됩니다. 저장된 암호로 보낸 요청이 401을 받으면 `fetchWithAuth`가 저장된 암호를 지우고, 헤더 자물쇠가 다시 잠긴 모양으로 바뀝니다(서버 암호를 바꾼 뒤 옛 암호가 남은 경우 등). 401은 암호 검사에서만 나오므로 다른 이유로 지워지지 않습니다. 429·503은 암호가 틀렸다는 뜻이 아니라 지우지 않습니다:

```typescript
import { fetchWithAuth } from "@/lib/password";

const res = await fetchWithAuth("/api/sync", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ section: "comprendre-actualite" }),
});
```

## 보안 기능

### Rate Limiting

Brute force 공격 방지를 위해 IP당 틀린 시도 제한이 적용됩니다. 틀린 시도만 한 번씩 세고, 맞는 암호를 넣으면 센 횟수를 지웁니다:

- **최대 시도 횟수**: 틀린 시도 20회 (스물한 번째 시도부터 429). 같은 집 Wi-Fi의 폰·PC가 한 IP로 함께 세어지므로 넉넉하게 둔다. 남은 횟수는 화면에 알리지 않는다(2026-12-06 사용자)
- **제한 기간**: 첫 실패부터 15분
- **제한 초과 시**: 429 응답 + 재시도 가능 시간 안내

### 응답 코드

| 코드 | 상황 | 메시지 |
|------|------|--------|
| 200 | 성공 | - |
| 401 | 암호 틀림 | "Mot de passe incorrect." |
| 429 | 시도 횟수 초과 | "Trop de tentatives. Réessayez dans N minute(s)." |
| 503 | 암호 미설정 | "ADMIN_PASSWORD non configuré sur le serveur." |

### 한계 (서버리스 환경)

In-memory rate limiting의 한계:
- 함수 인스턴스 재시작 시 카운터 초기화
- 여러 인스턴스에서 각각 별도 카운팅

더 견고한 보안이 필요하면:
- Upstash Redis
- Vercel KV
- Cloudflare WAF

## 파일 구조

```
src/lib/
├── auth.ts         # 서버사이드 인증 로직
├── password.ts     # 클라이언트사이드 암호 관리
└── rate-limit.ts   # Rate limiting 로직
```
