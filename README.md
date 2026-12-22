# 직관갈래 (kbo-calendar)

2027 KBO 리그 정규시즌 10개 구단의 경기 일정을 달력으로 보여 주는 모바일 웹사이트예요. React 19 + Vite 7로 만들었어요.

**https://yidanee39.github.io/kbo-calendar/**

## 할 수 있는 일

로그인 없이

- 구단을 하나 또는 여러 개 골라 달력·목록으로 보기. 홈 경기는 색을 채운 칸, 원정 경기(@)는 테두리만 있는 칸
- 우천취소, 일정 이동, 더블헤더, 추가 편성, 경기 결과 확인
- 🎲 오늘 뭐 먹지 룰렛 돌리고 결과를 이미지로 저장하고 보내기
- 그룹코드로 친구들의 그룹 달력 보기
- 화면 모드(자동·밝게·어둡게) 고르기

카카오로 로그인하면

- 고른 구단과 보기 방식을 계정에 저장해서 다른 기기에서도 똑같이 보기
- 경기마다 기록 남기기: 기분 이모지, 직관·집관, 응원한 팀, 좌석, MVP, 내용. 나만 볼 수 있고 직관 승률도 계산해요
- 그룹 만들기, 가입 신청과 승인, 멤버 등급과 별명
- 직관 횟수와 승률을 이미지 카드로 만들어 저장하고 보내기
- 그룹에서 경기마다 직관 모임을 만들고 참여하기

이름·이메일·프로필 사진은 받지 않고, 카카오의 회원번호로만 회원을 구분해요.

## 문서

- [docs/DESIGN.md](docs/DESIGN.md): 설계. 테이블, 등급과 권한, 화면 흐름, localStorage 키, 일정 변경 방식
- [CLAUDE.md](CLAUDE.md): 작업 규칙. 브랜치, 커밋과 PR, 코드 규칙
- [brand/README.md](brand/README.md): 로고 원본

## 실행

```bash
npm install
npm run dev      # http://localhost:5173/kbo-calendar/
npm run build    # dist/
```

## 배포

`main`에 머지되면 `.github/workflows/deploy.yml`이 빌드해서 GitHub Pages에 올려요. 작업은 `develop`에서 하고 PR로 머지해요.

## 일정 데이터

기본 일정은 `src/data/games.json`이에요. KBO가 2026년 12월 18일에 발표한 675경기(3월 20일~8월 29일)가 들어 있고, 남은 45경기는 시즌 중에 편성돼요. 시범경기는 일정이 발표되면 `src/data/preseason.json`에 같은 형식으로 넣어요.

```json
{"d":"2027-03-20","t":"14:00","a":"한화","h":"LG","s":"잠실"}
```

`d` 날짜, `t` 시작 시각, `a` 원정팀, `h` 홈팀, `s` 구장

취소·이동·추가 편성은 이 파일을 고치지 않고 공개 저장소 `yidanee39/kbo-calendar-data`의 `changes.json`에, 경기 결과는 `results.json`에 적어요. 관리 페이지(`/kbo-calendar/admin`)에서 깃허브 토큰으로 고칠 수 있어요([DESIGN 10장](docs/DESIGN.md)).

## 서버(Supabase) 새로 만들 때

지금 서버는 이미 연결돼 있어요. 다른 프로젝트로 옮기거나 처음부터 다시 만들 때만 필요해요.

1. Supabase 프로젝트를 만들고 SQL Editor에서 `supabase/migrations/`의 파일을 **001부터 번호순으로 모두** 실행해요.
2. `.env`의 `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`를 새 값으로 바꿔요. 공개돼도 되는 키(publishable)만 넣어요. secret 키는 절대 넣지 않아요.
3. 카카오 개발자 사이트에서 카카오 로그인을 켜고, Redirect URI에 `https://<프로젝트 ID>.supabase.co/auth/v1/callback`을 넣어요. 동의항목은 모두 "사용 안 함"이에요.
4. Supabase `Authentication`의 Kakao에 REST API 키와 Client Secret을 넣고 **Allow users without an email**을 켜요. URL Configuration에 사이트 주소와 `http://localhost:5173/kbo-calendar/`를 넣어요.
5. 카카오 어드민 키는 Supabase `Vault`에 `kakao_admin_key`라는 이름으로 넣어요. 회원 탈퇴 때 카카오 연결을 끊는 데 써요. 저장소에는 넣지 않아요.
6. DB 시간을 한국 시간으로 보고 싶으면 `alter database postgres set timezone to 'Asia/Seoul';`을 실행해요.

서버를 끄려면 `src/lib/supabase.js`의 `BACKEND_READY`를 `false`로 바꿔요. 로그인과 그룹 버튼이 "개발 중입니다" 알림으로 바뀌고 달력은 그대로 쓸 수 있어요.

## 구조

```
src/
  App.jsx                   주소에 따라 화면 고르기, 로그인 상태, 창 띄우기
  pages/
    HomePage.jsx            내 달력 (/kbo-calendar/), 기기 설정 옮기기
    GroupPage.jsx           그룹 달력 (/{코드}), 가입 신청
    ManagePage.jsx          멤버 관리 (/{코드}/manage)
    DiaryPage.jsx           경기기록 모아 보기 (/record)
    CardPage.jsx            직관 카드 만들기 (/card)
    FoodPage.jsx            오늘 뭐 먹지 룰렛 (/food)
    AdminPage.jsx           일정 변경과 경기 결과 관리 (/admin)
    MessagePage.jsx         없는 그룹 등 안내
  components/
    Header.jsx              상단 바
    MainMenu.jsx            ☰ 메뉴
    CalendarView.jsx        구단 선택 + 달력/목록 (내 달력·그룹 공용)
    TeamChips.jsx, MonthNav.jsx, Calendar.jsx, MonthList.jsx, DayDetail.jsx, GameRow.jsx, Notice.jsx
    DiaryModal.jsx          기록 창
    EventModal.jsx          직관 모임 창 (그룹)
    LoginModal.jsx, GroupModal.jsx, NicknameModal.jsx, WithdrawModal.jsx, Modal.jsx
    ShareImage.jsx          이미지 미리 보기와 저장·보내기 (직관 카드, 룰렛)
    GroupCode.jsx           그룹코드와 복사 버튼
    Footer.jsx              화면 모드, 문의하기
  data/
    games.json, preseason.json(시범경기), teams.js, moods.js
  lib/
    schedule.js             일정 계산, 일정 변경 반영, 더블헤더
    changes.js, results.js  일정 변경, 경기 결과 받기·검사, 직관 승률
    github.js               관리 페이지에서 깃허브에 저장하기
    supabase.js, auth.js    서버 연결, 카카오 로그인
    api.js                  DB 호출 모음
    usePersonalSettings.js  내 구단·보기 (로그인 중엔 계정, 아니면 기기)
    diaries.jsx, events.jsx, useGroup.js, groupCode.js, settings.js
    storage.js, useStoredState.js   localStorage 도우미, 예전 키 정리
    pageSheet.js            터치 기기에서 창을 고정하지 않고 띄우기
    shareCard.js            직관 카드 계산과 그리기
    foodImage.js            룰렛 결과 이미지 그리기
    shareImage.js           이미지 공통 틀과 PNG 만들기
    food.js, router.jsx, theme.js
scripts/fetch-results.mjs   경기 결과를 API에서 받기 (준비 중, 데이터 저장소의 Actions가 실행)
supabase/migrations/        DB 스크립트 (번호순)
public/                     아이콘, 링크 미리보기 이미지
brand/                      로고 원본
```

경기 일정과 시각은 바뀔 수 있으니 [KBO 공식 사이트](https://www.koreabaseball.com/Schedule/Schedule.aspx)에서도 확인하세요.
