# kbo-calendar

2027 KBO 리그 정규시즌 10개 구단 경기 일정을 달력으로 보여 주는 모바일 웹사이트입니다. React + Vite로 만들었어요.

- 구단 여러 개를 함께 고를 수 있어요. 홈 경기는 색을 채운 칸, 원정 경기(@)는 테두리만 있는 칸으로 표시해요
- 달력 보기와 목록 보기를 바꿀 수 있고, 휴대폰에서는 좌우로 밀어서 달을 넘길 수 있어요
- 선택한 구단 일정을 `.ics` 파일로 내려받아 휴대폰이나 구글 캘린더에 넣을 수 있어요
- 다크 모드를 지원하고, 마지막으로 고른 구단과 보기 방식을 기억해요

## 저장 키 (localStorage)

`username.github.io` 아래의 모든 프로젝트는 localStorage를 함께 쓰기 때문에, 이 앱이 저장하는 키는 모두 `kbo-calendar:`로 시작해요.

| 키 | 값 예시 | 설명 |
| --- | --- | --- |
| `kbo-calendar:teams` | `["KIA","LG","한화"]` | 선택한 구단 (빈 배열이면 전체) |
| `kbo-calendar:view` | `"cal"` / `"list"` | 달력 또는 목록 보기 |

## 실행

```bash
npm install
npm run dev      # 개발 서버 (http://localhost:5173/kbo-calendar/)
npm run build    # dist/ 폴더에 배포용 파일 생성
```

## 구조

```
src/
  App.jsx                 화면 전체 상태 (선택한 구단, 월, 날짜, 보기 방식)
  components/
    TeamChips.jsx         구단 선택 버튼
    MonthNav.jsx          이전/다음 달
    Calendar.jsx          달력
    DayDetail.jsx         선택한 날짜의 경기 목록
    MonthList.jsx         목록 보기
    GameRow.jsx           경기 한 줄
    Notice.jsx            하단 안내 문구
  data/
    games.json            경기 일정
    teams.js              구단 이름, 색, 구장
  lib/
    schedule.js           날짜·경기 계산
    ics.js                캘린더 파일(.ics) 만들기
    useStoredState.js     localStorage에 기억하는 useState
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
