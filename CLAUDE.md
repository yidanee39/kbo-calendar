# CLAUDE.md

**직관갈래**: 2027 KBO 정규시즌 일정을 달력으로 보여 주는 모바일 웹사이트. React 19 + Vite 7, GitHub Pages(`/kbo-calendar/`)에 배포.
사용자와는 한국어로 이야기해요.

## 명령어

```bash
npm install
npm run dev     # http://localhost:5173/kbo-calendar/
npm run build   # dist/
```

## 브랜치와 배포

- 작업은 `develop`에서 해요. Claude는 `develop`까지만 push해요.
- `main`에는 **사용자가 직접** GitHub PR(`develop` → `main`)로 머지해요. "Create a merge commit"으로 하고, `develop`은 지우지 않아요.
- `main`에 머지되면 `.github/workflows/deploy.yml`이 Pages에 자동 배포해요.

## 커밋과 PR

제목은 `머리말: 무엇을 바꿨는지`로 써요. 한국어로, 50자 안팎, 마침표 없이.

| 머리말 | 언제 | 예 |
| --- | --- | --- |
| `feat` | 새 기능, 동작 바꾸기 | `feat: 멤버 별명 바꾸기` |
| `fix` | 버그 고치기 | `fix: 로그아웃해도 구단 선택이 남는 문제` |
| `design` | 동작은 그대로, 모양·문구만 | `design: 로그인 안내 문구 줄이기` |
| `docs` | 문서만 | `docs: 커밋 규칙 추가` |
| `refactor` | 동작은 그대로, 코드 정리 | `refactor: 기록 창 코드 나누기` |
| `chore` | 설정, 패키지, 배포 | `chore: Vite 업데이트` |

- 한 커밋에는 한 가지만 담아요. 섞였으면 가장 중요한 것의 머리말을 써요.
- 제목으로 부족할 때만 한 줄 띄우고 본문에 **이유**를 써요.
- DB 스크립트가 있으면 커밋 본문과 PR 내용에 `DB: 007_nickname.sql 실행 필요`처럼 한 줄 적어요.
- 머지할 것이 생기면 Claude가 PR의 **제목과 내용**을 복사하기 좋게 코드 블록 두 개로 줘요. 제목은 커밋과 같은 형식(섞이면 대표 하나), 내용은 "바뀐 점" 같은 소제목 없이 바로 목록으로 써요.
- 이 규칙을 만들기 전 커밋은 고치지 않아요.

## 규칙

- localStorage 키는 반드시 `kbo-calendar:`로 시작해요. 같은 도메인의 다른 프로젝트와 겹치지 않게 하려는 거예요.
- 구단 목록은 한글로 읽은 가나다 순서로 정렬해요(`src/data/teams.js`의 `reading` 필드). 이 정렬 기준은 화면에 보이지 않게 해요.
- 경기 식별자 `game_key`는 `날짜-원정-홈` 형식이에요. 예: `2027-03-20-한화-LG`
- 일정 변경(취소·이동·추가)은 사이트 코드가 아니라 `yidanee39/kbo-calendar-data`의 `changes.json`에 있어요. 경기 결과는 같은 저장소의 `results.json`이에요. 관리 페이지 `/kbo-calendar/admin`이 둘 다 고쳐요(DESIGN 10장). `game_key`는 원래 편성 기준으로 고정이에요.
- `src/data/games.json`의 출처는 KBO 공식 일정(2026-12-18 발표)이에요. 지금은 8월 29일까지 675경기만 있어요. 형식: `{"d","t","a"(원정),"h"(홈),"s"(구장)}` 시범경기는 `src/data/preseason.json`에 같은 형식으로 넣고(지금은 비어 있음), 개막일보다 빠른 날짜로 구분해요(DESIGN 8장).
- 화면 변경 요청은 Figma 프레임 링크로 받을 수 있어요. 화면: https://www.figma.com/design/00GoISwR9nZ59XCaogCIBh

## 서버 연결

- Supabase 연결은 `src/lib/supabase.js`의 `BACKEND_READY` 스위치 하나로 켜고 꺼요. 지금은 켜져 있어요(프로젝트 `uzawziymqywqcbwnypzg`, 주소·공개 키는 `.env`).
- 비밀 키(Supabase secret 키, 카카오 어드민 키, 깃허브 토큰, API-Sports 키)는 저장소·`.env`·대화에 넣지 않아요. 카카오 어드민 키는 Supabase Vault에만, API-Sports 키는 `kbo-calendar-data`의 Actions Secrets에만 있어요.
- DB 스키마·권한·함수는 `supabase/migrations/`의 번호순 SQL 파일(001_init, 002_game_diaries, 003_privacy, 004_diary_per_game, 005_account, 006_kakao_unlink, 007_nickname, 008_events, 009_cheer_team). 이미 실행한 파일은 고치지 않고 새 번호의 파일을 추가해요. SQL Editor에서 실행하는 건 사용자가 해요.
- 비로그인 사용자는 서버 요청 없이 개인 모드를 쓸 수 있어야 해요. 그룹 화면은 개인 설정 키(`teams`, `view`)를 건드리지 않아요.

## 설계

테이블·권한·화면 흐름·localStorage 키는 설계 문서를 따라요. 동작을 바꾸면 설계 문서도 같은 커밋에서 고쳐요.

@docs/DESIGN.md
