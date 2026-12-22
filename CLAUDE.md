# CLAUDE.md

**야구달력**: 2027 KBO 정규시즌 일정을 달력으로 보여 주는 모바일 웹사이트. React 19 + Vite 7, GitHub Pages(`/kbo-calendar/`)에 배포.
사용자와는 한국어로 이야기해요.

## 명령어

```bash
npm install
npm run dev     # http://localhost:5173/kbo-calendar/
npm run build   # dist/
```

## 브랜치와 배포

- 작업은 `develop`에서 해요. `main`으로의 머지와 push는 사용자가 요청할 때만 해요.
- `main`에 push하면 `.github/workflows/deploy.yml`이 Pages에 자동 배포해요.

## 규칙

- localStorage 키는 반드시 `kbo-calendar:`로 시작해요. 같은 도메인의 다른 프로젝트와 겹치지 않게 하려는 거예요.
- 구단 목록은 한글로 읽은 가나다 순서로 정렬해요(`src/data/teams.js`의 `reading` 필드). 이 정렬 기준은 화면에 보이지 않게 해요.
- 경기 식별자 `game_key`는 `날짜-원정-홈` 형식이에요. 예: `2027-03-20-한화-LG`
- 일정 변경(취소·이동·추가)은 사이트 코드가 아니라 `yidanee39/kbo-calendar-data`의 `changes.json`에 있어요. 관리 페이지 `/kbo-calendar/admin`이 고쳐요(DESIGN 10장). `game_key`는 원래 편성 기준으로 고정이에요.
- `src/data/games.json`의 출처는 KBO 공식 일정(2026-12-18 발표)이에요. 지금은 8월 29일까지 675경기만 있어요. 형식: `{"d","t","a"(원정),"h"(홈),"s"(구장)}`
- 화면 변경 요청은 Figma 프레임 링크로 받을 수 있어요. 화면: https://www.figma.com/design/00GoISwR9nZ59XCaogCIBh

## 서버 연결

- Supabase 연결은 `src/lib/supabase.js`의 `BACKEND_READY` 스위치 하나로 켜고 꺼요. develop에서 켰어요(Supabase 프로젝트 `uzawziymqywqcbwnypzg`, 주소·공개 키는 `.env`). 카카오 로그인으로 확인한 뒤 main에 올려요.
- DB 스키마·권한·함수는 `supabase/migrations/`의 번호순 SQL 파일(001_init, 002_game_diaries, 003_privacy, 004_diary_per_game, 005_account, 006_kakao_unlink, 007_nickname). 테이블을 바꿀 때는 새 번호의 파일을 추가해요.
- 비로그인 사용자는 서버 요청 없이 개인 모드를 쓸 수 있어야 해요. 그룹 화면은 개인 설정 키(`teams`, `view`)를 건드리지 않아요.

## 설계

그룹 기능(Supabase, 카카오 로그인, 등급, 직관 일정)의 테이블·권한·화면 흐름은 설계 문서를 따라요.

@docs/DESIGN.md
