# 이어서 할 일 (2026-11-29 세션 정리)

## 다음에 이어갈 지점
- 12월 = 4분기 말하기 챌린지 마지막 달. 12-01~12-30 ChatGPT 30회차(E169~E258, 카드는 이미 있음). 사용자가 몇 회차 뒤 "정리해 줘"라고 하면 11월과 같은 흐름으로 정리하고, v11의 「스스로 대답」 단계에서 막히지 않고 대답한 비율을 따로 센다(대화 능력 변화를 볼 지표).
- 11월 말하기 30/30 끝(2026-11-29). 11-23~11-30 사본·진도·버즈 기록을 정리했고 11월 대화방 이름을 `11-01`~`11-30`으로 바꿨다. 11월은 맥북으로 카드를 보며 했다(사용자). 녹음 길이로 잰 말 속도는 1분에 약 96 → 140~155단어(`speaking/state/current.md`). 사용자 자평은 대화 능력은 그대로, 읽기·발음·익숙함은 나아짐(버즈 11월 회고).
- 말 속도 재는 법: ChatGPT 대화 JSON의 사용자 음성 part `audio_asset_pointer.metadata`의 `end - start`(초)와 받아쓴 글의 단어 수. 10-01~10-23 대화엔 이 값이 없다.
- ChatGPT 지침 v11(2026-11-29): 질문의 대답을 한 번 듣고 따라 한 뒤 다시 질문받는 순서로 바꾸고, 11월에 되풀이된 선생님 위반을 최우선에 넣었다. 근거·변경은 `speaking/chatgpt-instructions-notes.md`. 다음 첫 메시지는 `speaking/state/current.md` "다음"에 있다.
- 남은 12월 일: 반복 오류 작문 카드(반과거 지나치게 쓰기, « tourner en rond », tu 명령형)를 `writing/active-cards.md`에 더한다. 12-01 첫 수업 사본으로 v11이 지켜지는지 본다.
- 12-26(알림 있음): 1월 표현 E259~를 만들고, 연습 화면 검토에 더한다(`pnpm expressions:review-todo`).

## 사용자가 할 일 (책상에도 있음)
- 프랑스어 사이트 새 구조를 폰에서 확인한다. 관리자 암호를 다시 넣고 연습 범위를 저장한다. 연습을 한 판 해 본다. 폰과 맥의 「익힘」이 같은지 본다. DELF를 맛본다. 주소는 https://study-fr.byb.kr
- 일본어 자막으로 볼 애니·드라마를 알려 준다. 회사 일본어 스터디 그룹이 있는지 확인한다.
- 서버 authorized_keys에서 옛 FTF 배포 키 줄을 지운다.
- 채널 확인: 구독 중인 French Facile이 @FrenchFacile12가 맞는지 본다. 새 유튜브 채널 평가(`docs/youtube-channels/2026-11-09-새채널-시험평가.md`)를 보고 뺄 채널이 있는지 정한다.

## FTF 합치기 (2026-11-23 끝남)
- FTF는 이 저장소 `app/`으로 옮겼다. 운영 주소는 https://study-fr.byb.kr, 옛 `ftf.byb.kr`은 301로 넘어간다. 옛 FTF GitHub 저장소는 archive했고 로컬 clone도 지웠다. 앱의 명령·배포는 `app/HANDOFF.md`와 `app/docs/`를 본다.
- 숫자 듣기(`/numbers`)와 학습 영역 구조(`/parler`·`/ecouter`·`/suivi`, 아래 탭)를 넣었다. 새 구조가 괜찮은지는 사용자가 써 보며 판단한다.
- 2026 Q1 버즈챌린지는 사이트 화면이 인증이었다. `buzz-challenge/README.md`에 링크를 합쳤다.

## 일본어·언어 공통 (기록 위치)
- 2027 계획: `~/personal/notes/언어/언어 학습 로드맵.md` "2027 다시 정한 것". 일본어 사이트(study-ja.byb.kr)는 study-japanese 세션이 맡는다(인계 문서 `~/personal/notes/언어/일본어/study-japanese 시작 인계.md`).
- 언어 공통 교훈: `~/personal/notes/언어/언어 일반 이론·학습법/언어 공통 교훈.md`. 노트 폴더는 로컬 git으로 이력을 보호한다(매일 23:40 자동 커밋).

## 끝난 것의 상태
- **맥락 문장 450개 검토는 끝났다.** 고치면 `node speaking/tools/build-contexts.mjs`로 다시 만들고 ChatGPT 소스 파일도 바꿔야 한다.
- **ChatGPT 소스**: `speaking/chatgpt-sessions.md`를 2026-11-23에 다시 올렸다(소스 탭 "…" → 삭제 → 새 파일 올리기).
- **유튜브 자막 평가 흐름**: byb.kr 서버가 매주 일요일 04:00 KST에 새 자막을 `docs/youtube-channels/raw/`에 커밋·push한다. 사용자가 "유튜브 정리해 줘"라고 하면 pull 한 뒤 평가한다. 자세한 것은 `docs/youtube-channels/README.md`.

## 세션이 나중에 할 일 (선택)
- 헤이즐 eCDS2w9pxAA 정밀 평가.
- 음성을 받아야 하는 일은 사용자 승인 뒤에: 데일리랭귀지 자막 없는 영상 41편 받아쓰기, 클립 자르기.
- 답하지 않은 옛 질문: 일본어를 한 분기 미루고 DELF B1을 준비할지. 2026-11-23 계획 논의에서 2027-01-01 일본어 시작으로 정해져 사실상 풀렸다.

## 켜 둔 것
- byb.kr 서버 cron(매주 일요일 04:00 KST, 유튜브 자막 주간 수집). 일부러 켜 둔다. 끄는 법은 ybbarng/servers 저장소 `byb.kr/jobs/youtube-subs/`.
- 이 세션이 띄운 서버·백그라운드 명령·Monitor는 없다.
