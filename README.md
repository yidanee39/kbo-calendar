# 야구달력 (kbo-calendar)

2027 KBO 리그 정규시즌 10개 구단 경기 일정을 달력으로 보여 주는 모바일 웹사이트입니다. React + Vite로 만들었어요.

- 구단 여러 개를 함께 고를 수 있어요. 홈 경기는 색을 채운 칸, 원정 경기(@)는 테두리만 있는 칸으로 표시해요
- 달력 보기와 목록 보기를 바꿀 수 있고, 휴대폰에서는 좌우로 밀어서 달을 넘길 수 있어요
- 그룹 기능(카카오 로그인, 그룹 생성·연결, 가입 승인)은 코드만 준비돼 있고 서버 연결 전이에요. 지금은 "개발 중입니다" 알림이 떠요
- 다크 모드를 지원하고, 마지막으로 고른 구단과 보기 방식을 기억해요

## 문서

- [docs/DESIGN.md](docs/DESIGN.md): 그룹 기능 설계(테이블, 등급과 권한, 화면 흐름)와 localStorage 키 목록
- [CLAUDE.md](CLAUDE.md): Claude Code가 이 저장소에서 작업할 때 지키는 규칙

## 서버(Supabase) 연결하기

지금은 `src/lib/supabase.js`의 `BACKEND_READY = false`로 꺼져 있어요. 켤 때:

1. Supabase 프로젝트를 만들고 SQL Editor에서 `supabase/migrations/`의 SQL 파일을 번호순(001 → 002)으로 실행해요
2. `npm install @supabase/supabase-js`
3. `.env.example`을 `.env.local`로 복사하고 주소와 anon key를 넣어요 (배포용 값은 GitHub Actions 설정에도 넣어야 해요)
4. `src/lib/supabase.js`의 `loadClient()` 안 주석을 풀고 `BACKEND_READY`를 `true`로 바꿔요
5. 카카오 로그인은 Supabase Authentication → Providers → Kakao에서 연결해요

## 일정 변경 (우천취소·일정 이동·추가 편성)

일정 변경은 별도 공개 저장소 `yidanee39/kbo-calendar-data`의 `changes.json`에 있고, 사이트가 열릴 때 받아서 반영해요.
`https://yidanee39.github.io/kbo-calendar/admin`에서 깃허브 토큰으로 고칠 수 있어요. 자세한 내용은 `docs/DESIGN.md` 10장.

## 실행

```bash
npm install
npm run dev      # 개발 서버 (http://localhost:5173/kbo-calendar/)
npm run build    # dist/ 폴더에 배포용 파일 생성
```

## 구조

```
src/
  App.jsx                 주소에 따라 화면 고르기, 로그인 상태, 모달
  pages/
    HomePage.jsx          개인 모드 (/kbo-calendar/), "계정에 저장할까요?" 알림
    GroupPage.jsx         그룹 화면 (/kbo-calendar/{코드}), 가입 신청
    ManagePage.jsx        멤버 관리 (/kbo-calendar/{코드}/manage)
    MessagePage.jsx       없는 그룹·준비 중 안내
  components/
    Header.jsx            상단 바 (그룹 연결, 로그인 버튼)
    CalendarView.jsx      구단 칩 + 달력/목록 (개인·그룹 공용)
    GroupModal.jsx        그룹 생성 / 그룹 연결
    LoginModal.jsx        카카오 로그인 + 로그인 유지
    Modal.jsx             공용 모달
    TeamChips.jsx, MonthNav.jsx, Calendar.jsx, DayDetail.jsx, MonthList.jsx, GameRow.jsx, Notice.jsx
  data/
    games.json            경기 일정
    teams.js              구단 이름, 색, 구장
  lib/
    supabase.js           서버 연결 스위치(BACKEND_READY), 로그인 유지 저장소
    api.js                DB 함수 호출 모음
    auth.js               로그인 상태, 카카오 로그인
    usePersonalSettings.js 개인 설정: 기기 저장 ↔ 계정 저장
    useGroup.js           그룹 데이터 불러오기
    router.jsx            주소 읽기, 이동
    storage.js            kbo-calendar: 접두사 localStorage 도우미
    settings.js, groupCode.js, schedule.js, useStoredState.js
supabase/migrations/001_init.sql   테이블, 권한(RLS), DB 함수
public/                           파비콘, 홈 화면 아이콘, 링크 미리보기 이미지
brand/                            로고 원본과 카카오톡 채널 프로필 이미지 (brand/README.md)
```

## 데이터

`src/data/games.json`에는 KBO가 2026년 12월 18일 발표한 2027 정규시즌 일정(3월 20일~8월 29일, 675경기)이 들어 있어요.
남은 45경기(구단당 9경기)는 KBO가 시즌 중에 편성하면 같은 형식으로 추가하면 돼요.

```json
{"d":"2027-03-20","t":"14:00","a":"한화","h":"LG","s":"잠실"}
```

`d` 날짜, `t` 시작 시각, `a` 원정팀, `h` 홈팀, `s` 구장

## 배포 (GitHub Pages)

`main` 브랜치에 올라가면 `.github/workflows/deploy.yml`이 자동으로 빌드해서 배포해요.
처음 한 번만 저장소 Settings → Pages → Source를 **GitHub Actions**로 지정해 주세요.
배포 주소는 `https://yidanee39.github.io/kbo-calendar/`예요.

일정과 경기 시각은 바뀔 수 있으니 [KBO 공식 사이트](https://www.koreabaseball.com/Schedule/Schedule.aspx)에서도 확인하세요.
