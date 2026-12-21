# 설계 문서

> 상태: 그룹 기능 **코드와 DB 스크립트(`supabase/migrations/001_init.sql`)는 준비됐고, 서버 연결 전**이에요(`src/lib/supabase.js`의 `BACKEND_READY = false`). 지금은 헤더의 [그룹 연결]·[로그인] 버튼이 바로 "개발 중입니다" 알림을 띄우고, 그룹 주소로 들어오면 "준비 중" 안내가 나와요. 직관 일정 화면은 DB 연결 후 함께 설계해요. **경기 일기**(8장)도 화면과 DB 스크립트(`002_game_diaries.sql`)가 준비됐고, 지금은 [일기] 버튼이 "개발 중입니다" 알림을 띄워요.

- 화면 디자인: [Figma · KBO 캘린더 2027](https://www.figma.com/design/00GoISwR9nZ59XCaogCIBh)
- ERD: [FigJam · KBO 캘린더 2027 - DB ERD](https://www.figma.com/board/synqTQgt1rZM3cZvQINHA3)

## 1. 개요

| 모드 | 주소 | 데이터 위치 |
| --- | --- | --- |
| 개인 모드 (구현됨) | `/kbo-calendar/` | 브라우저 localStorage |
| 그룹 모드 (설계) | `/kbo-calendar/{그룹코드}` | Supabase DB, localStorage는 사본만 |

localStorage는 브라우저마다 따로 있어서 다른 사람과 공유할 수 없어요. 그래서 그룹이 함께 쓰는 값은 서버 DB(Supabase, 무료 플랜)에 두고, 브라우저에는 사본만 저장해요. 다른 사람이 바꾼 값은 **새로고침할 때** 반영돼요(실시간 반영 없음).

- 로그인: 카카오 로그인. 카카오 고유 ID만 쓰고 닉네임·이메일·프로필 사진은 받지 않아요. 로그인 화면에 **로그인 유지** 체크박스가 있어요(5장).
- 로그인 회원은 경기마다 **일기**를 쓸 수 있어요(하루 하나, 나만 보기, 8장).
- 로그인하지 않아도 개인 모드는 지금처럼 기기 저장만으로 쓸 수 있어요. 로그인하면 개인 설정을 계정(DB)에 저장할 수 있어요(5장).
- 개인 모드의 "내 캘린더에 추가"(.ics) 버튼은 그룹 기능을 만들 때 **삭제**하고, 그 자리에 **그룹 연결** 버튼을 둬요.

## 2. 등급과 권한

### 등급

| 등급 | 이름 | 설명 |
| :-: | --- | --- |
| 1 | 그룹장 | 모든 권한. 그룹당 한 명 |
| 2 | 매니저 | 공유 구단·보기 변경, 직관 일정 관리, 가입 승인, 3·4등급 내보내기 |
| 3 | 정회원 | 직관 일정 참여 신청·취소 (본인만) |
| 4 | 준회원 | 3등급과 같음. 가입 승인 시 기본 등급. 나중에 3등급과 차이를 둘 수 있게 따로 둠 |

### 권한표

| 할 수 있는 일 | 비로그인·미가입·신청 중 | 4 | 3 | 2 | 1 |
| --- | :-: | :-: | :-: | :-: | :-: |
| 그룹 캘린더·직관 일정·참여자 조회 | ✅ | ✅ | ✅ | ✅ | ✅ |
| 그룹 생성 | 로그인 시 ✅ | ✅ | ✅ | ✅ | ✅ |
| 가입 신청 | 로그인 시 ✅ | – | – | – | – |
| 본인 참여 신청·취소 | ❌ | ✅ | ✅ | ✅ | ✅ |
| 직관 일정 추가·수정·삭제 | ❌ | ❌ | ❌ | ✅ | ✅ |
| 다른 사람 참여 취소 | ❌ | ❌ | ❌ | ✅ | ✅ |
| 가입 승인·거절, 자기보다 낮은 등급 내보내기 | ❌ | ❌ | ❌ | ✅ | ✅ |
| 공유 구단·보기 변경 | ❌ | ❌ | ❌ | ✅ | ✅ |
| 등급 변경, 그룹 이름 수정·삭제 | ❌ | ❌ | ❌ | ❌ | ✅ |

- 비로그인·미승인·3·4등급 사용자는 공유 구단·보기를 **조회만** 할 수 있어요. 칩을 눌러 화면을 잠깐 바꿔 볼 수는 있지만 [저장] 버튼이 없고, 새로고침하면 그룹 설정으로 돌아가요.
- 권한 검사는 등급 숫자를 직접 비교하지 않고 `level_permissions` 표를 보는 `has_permission(group_code, permission)` 함수로 해요. 등급별 권한을 바꿀 때는 표의 행만 고치면 돼요.

| permission | 1 | 2 | 3 | 4 |
| --- | :-: | :-: | :-: | :-: |
| `group.manage` (그룹 이름 수정·삭제) | ✅ | | | |
| `group.state` (공유 구단·보기 변경) | ✅ | ✅ | | |
| `member.change_level` | ✅ | | | |
| `member.approve` | ✅ | ✅ | | |
| `member.remove` | ✅ | ✅ | | |
| `event.write` | ✅ | ✅ | | |
| `participant.remove_any` | ✅ | ✅ | | |
| `participant.self` | ✅ | ✅ | ✅ | ✅ |

## 3. 테이블

### 공통 컬럼 (모든 테이블)

| 컬럼 | 타입 | 채우는 방식 |
| --- | --- | --- |
| created_dt | timestamptz, NOT NULL | 처음 저장할 때 현재 시각 |
| created_id | uuid → profiles, null 가능 | 처음 저장할 때 로그인한 사용자 |
| updated_dt | timestamptz, NOT NULL | 저장할 때마다 현재 시각 |
| updated_id | uuid → profiles, null 가능 | 저장할 때마다 로그인한 사용자 |

DB 트리거가 채워요. 앱이 보낸 값은 무시해요. 시스템이 넣는 기본 데이터는 `*_id`가 null이에요.
아래 표에서는 공통 컬럼을 생략했어요.

### profiles — 로그인 사용자

| 컬럼 | 타입 | 설명 |
| --- | --- | --- |
| id | uuid, PK → auth.users | Supabase 사용자 ID (카카오 고유번호와 연결) |

### member_levels — 등급표 (기본 데이터 1~4)

| 컬럼 | 타입 | 설명 |
| --- | --- | --- |
| level | smallint, PK | 1~4 |
| name | text | 그룹장, 매니저, 정회원, 준회원 |
| description | text | |
| sort_order | smallint | |

### level_permissions — 등급별 권한

| 컬럼 | 타입 | 설명 |
| --- | --- | --- |
| level | smallint, PK, FK → member_levels | |
| permission | text, PK | 2장의 permission 값 |

### groups — 그룹

| 컬럼 | 타입 | 설명 |
| --- | --- | --- |
| code | varchar(8), PK | 그룹코드 (지금은 6자리, 4장) |
| name | text, null 가능 | 그룹 이름 |

- 그룹장은 group_members에서 1등급인 사람이에요(`owner_id` 컬럼 없음).
- 한 사람이 만들 수 있는 그룹은 최대 5개예요.

### user_settings — 로그인 사용자의 개인 설정

| 컬럼 | 타입 | 설명 |
| --- | --- | --- |
| user_id | uuid, PK, FK → profiles | |
| key | text, PK | `teams`, `view` |
| value | jsonb | |

- 본인 것만 조회·저장할 수 있어요(RLS: `user_id = auth.uid()`).
- 개인 모드(`/kbo-calendar/`)에서만 써요. 그룹 화면에서는 쓰지 않아요.

### game_diaries — 경기 일기 (8장)

| 컬럼 | 타입 | 설명 |
| --- | --- | --- |
| id | uuid, PK | |
| user_id | uuid, FK → profiles | 작성자 (기본값 auth.uid()) |
| game_key | text, NOT NULL | 그날 어떤 경기에 대한 일기인지. `2027-03-20-한화-LG` |
| game_date | date, NOT NULL | game_key의 날짜와 같아야 해요(CHECK) |
| mood | text, NOT NULL | 감정 코드 `joy` `love` `content` `meh` `sorry` `sad` `angry` `shock` |
| watched | text, null 가능 | `stadium`(직관) / `tv`(집관) |
| seat | text, 최대 50자, null 가능 | 좌석 |
| mvp | text, 최대 20자, null 가능 | 오늘의 MVP (직접 입력) |
| content | text, 최대 1,000자, null 가능 | 일기 내용 |

- **하루에 하나**: UNIQUE(user_id, game_date)
- 본인 것만 조회·작성·수정·삭제할 수 있어요(RLS: `user_id = auth.uid()`). 비로그인은 접근할 수 없어요.

### group_members — 가입 신청과 멤버

| 컬럼 | 타입 | 설명 |
| --- | --- | --- |
| group_code | varchar(8), PK, FK → groups | |
| user_id | uuid, PK, FK → profiles | |
| nickname | text, 최대 20자 | 가입 신청 때 본인이 입력하는 그룹 안 별명 |
| status | text | `pending` / `approved` / `rejected` |
| level | smallint, FK → member_levels, null 가능 | 승인 전 null, 승인 시 4 |

- 그룹당 1등급은 한 명뿐이에요(`level = 1`인 행에 대한 부분 유니크 인덱스).
- 멤버를 내보내면 그 사람의 참여 신청(event_participants)도 함께 지워요.

### group_state — 그룹이 공유하는 설정

| 컬럼 | 타입 | 설명 |
| --- | --- | --- |
| group_code | varchar(8), PK, FK → groups | |
| key | text, PK | `teams`, `view` |
| value | jsonb | 예: `["KIA","LG","한화"]`, `"cal"`. teams는 고른 구단 목록이고, 10개 모두면 전체, `[]`이면 선택 없음 |

두 사람이 같은 키를 바꾸면 나중에 저장한 값이 남아요.

### group_events — 직관 일정

| 컬럼 | 타입 | 설명 |
| --- | --- | --- |
| id | uuid, PK | |
| group_code | varchar(8), FK → groups | |
| game_key | text | `날짜-원정-홈`, 예: `2027-03-20-한화-LG` |
| meet_at | timestamptz, null 가능 | 모이는 시간 |
| meet_place | text, null 가능 | 모이는 장소 |
| capacity | smallint, NOT NULL, 1 이상 | 정원. 일정 만들 때 필수 |
| memo | text, null 가능 | |

- **경기당 일정은 하나**: UNIQUE(group_code, game_key)

### event_participants — 직관 참여 신청

| 컬럼 | 타입 | 설명 |
| --- | --- | --- |
| event_id | uuid, PK, FK → group_events (ON DELETE CASCADE) | |
| user_id | uuid, PK, FK → profiles | |

- 참여 신청은 DB 함수로만 해요. 함수 안에서 행을 잠근 뒤 정원을 확인해서, 동시에 눌러도 정원을 넘지 않아요.

### ERD

```mermaid
erDiagram
    PROFILES ||--o{ USER_SETTINGS : saves
    PROFILES ||--o{ GAME_DIARIES : writes
    PROFILES ||--o{ GROUP_MEMBERS : joins
    GROUPS ||--o{ GROUP_MEMBERS : has
    MEMBER_LEVELS |o--o{ GROUP_MEMBERS : grades
    MEMBER_LEVELS ||--|{ LEVEL_PERMISSIONS : grants
    GROUPS ||--o{ GROUP_STATE : stores
    GROUPS ||--o{ GROUP_EVENTS : schedules
    GROUP_EVENTS ||--o{ EVENT_PARTICIPANTS : has
    PROFILES ||--o{ EVENT_PARTICIPANTS : applies
```

모든 테이블의 `created_id`, `updated_id`는 profiles를 가리켜요(그림에서는 생략).

## 4. 보안

- 모든 테이블에 RLS를 켜고 2장의 권한표를 DB에서 강제해요. 화면에서 버튼을 숨기는 것만으로는 막지 않아요.
- 쓰기는 DB 함수(security definer)로만 해요: `create_group`, `request_join`, `decide_join`, `change_level`, `remove_member`, `set_state`, `upsert_event`, `delete_event`, `join_event`, `leave_event`.
- 비로그인 조회는 `get_group(code)` 함수로만 받아요. 코드를 모르면 그룹 목록을 훑어볼 수 없어요.
- 그룹코드: **6자리**, 헷갈리는 글자(0, O, 1, I, L)를 뺀 대문자와 숫자 31종(`23456789ABCDEFGHJKMNPQRSTUVWXYZ`)으로 서버에서 만들어요(약 8.9억 가지). 겹치면 다시 만들고, 입력은 대소문자를 구분하지 않아요.
  - 자릿수는 `create_group` 안의 상수 하나예요. 컬럼은 `varchar(8)`이고 6~8자리를 모두 받아들이므로, 나중에 8자리로 바꿔도 기존 6자리 코드는 그대로 쓸 수 있어요.
  - 코드를 맞혀도 조회만 가능하고 가입은 승인이 필요해요. 그룹에는 개인정보가 없어요.

## 5. 화면과 주소

| 주소 | 화면 |
| --- | --- |
| `/kbo-calendar/` | 개인 모드 |
| `/kbo-calendar/{코드}` | 그룹 캘린더. 상단에 내 상태(보기 전용 / 승인 대기 / 등급)와 [가입 신청] 버튼 |
| `/kbo-calendar/{코드}/manage` | 1·2등급 전용. 가입 승인·거절, 멤버 목록, 등급 변경(1등급만) |

- 헤더의 **그룹 연결** 버튼을 누르면 모달이 떠요: [그룹 생성 / 그룹 연결].
  - 연결: **로그인 없이** 코드를 입력하면 그룹이 있는지 확인하고 이동해요. 비회원·미가입자는 보기 전용으로 보여요.
  - 생성: 로그인이 필요해요(안 됐으면 로그인 안내). `create_group()`으로 코드를 받고, 지금 고른 구단·보기를 그룹 초기값으로 저장한 뒤 `/kbo-calendar/{코드}`로 이동해요.
  - 그룹 화면의 [가입 신청]도 누를 때 로그인이 필요해요.
- 없는 코드나 잘못된 주소로 들어오면 "없는 그룹" 안내와 [내 달력으로] 버튼을 보여 줘요.
- 그룹 화면에서는 개인 설정 키(`kbo-calendar:teams`, `view`)를 읽지도 쓰지도 않아요. 보기 전용 상태에서 바꾼 칩은 메모리에만 있다가 새로고침하면 사라져요.
- GitHub Pages에는 `/kbo-calendar/{코드}` 파일이 없어서 404가 나요. 빌드할 때 `404.html`을 만들어 앱으로 넘겨요.

### 구단 선택 바 (개인 모드, 그룹 1·2등급 공통)

- 칩은 가로로 밀지 않고 **여러 줄로 감싸서** 10개 구단이 한눈에 보여요. [저장] 버튼은 마지막 줄 오른쪽 끝에 붙어요.
- **전체** 칩: 누르면 10개 구단이 모두 선택돼요. 모두 선택된 상태에서 다시 누르면 전부 해제돼서 달력에 아무 경기도 나오지 않아요("구단을 선택하면 경기가 보여요").
- 칩을 누르면 달력은 **바로** 바뀌지만, 기기·계정·그룹에는 **[저장]을 눌러야** 저장돼요. 저장하지 않고 새로고침하면 마지막으로 저장한 선택으로 돌아가요.
- [저장]하면 칩 줄이 요약 한 줄(예: "● ● ● KIA · LG · 한화")로 접히고, 버튼은 **[변경]**으로 바뀌어요. [변경]을 누르면 칩 줄이 다시 펼쳐져요.
- 저장된 선택이 있으면 다음에 들어올 때 접힌 채로 시작해요. 처음 방문(저장 기록 없음)이면 펼친 채로, 전체 선택 상태로 시작해요.
- 달력/목록 보기 버튼은 지금처럼 누르는 즉시 저장돼요.
- 그룹 화면에서 [저장]·[변경]은 공유 구단을 바꿀 수 있는 1·2등급에게만 보여요. 나머지는 칩 줄이 펼쳐진 채로, 저장 버튼 없이 보여요.

### 로그인

- 로그인 안내에는 [카카오로 로그인] 버튼과 **로그인 유지** 체크박스가 있어요.
  - 체크하면 세션을 localStorage에 저장해서 브라우저를 껐다 켜도 로그인이 유지돼요.
  - 체크하지 않으면 세션을 sessionStorage에 저장해서 브라우저(탭)를 닫으면 로그아웃돼요.
  - 체크 상태는 `kbo-calendar:remember-me`에 저장해요. 카카오 로그인은 다른 페이지로 갔다가 돌아오는 방식이라, 이동하기 전에 미리 저장해 둬요. 다음 로그인 때 체크 상태를 그대로 보여 줘요.
  - supabase-js에 저장소를 고르는 사용자 정의 storage를 넘겨서 구현해요. 이 체크박스는 카카오 쪽 로그인 상태에는 영향을 주지 않아요.

### 개인 모드 첫 접속 흐름 (`/kbo-calendar/`)

```
1. 로그인 여부 확인 (기기에 저장된 세션이 있는지만 봄. 없으면 서버 요청도, 로그인 코드 로딩도 없음)
├─ 로그인 안 됨 → localStorage 값으로 표시
└─ 로그인 됨 → 2. DB(user_settings) 조회
   ├─ DB에 값 있음 → DB 값으로 표시, 이후 변경도 DB에 저장
   └─ DB에 값 없음 → 3. localStorage 확인
      ├─ 없음(또는 기본값 "전체·달력"과 같음) → 기본값 표시, 알럿 없음
      └─ 있음 → localStorage 값으로 표시하고 알럿
         "이 기기에 저장된 설정을 내 계정에 저장할까요?"
         ├─ 예 → DB에 저장, 이후 변경도 DB에 저장
         └─ 아니요 → 기기에만 계속 저장
                    + 구단 칩 아래 안내 줄 "이 설정은 이 기기에만 저장돼요 · 내 계정에 저장" (누르면 "예"와 같음)
```

- 알럿은 계정·기기마다 한 번만 띄워요. 아니요를 누르면 `kbo-calendar:sync-dismissed:{사용자ID}`에 기록하고, 안내 줄만 남겨요.
- 카카오 로그인 후 돌아온 순간에도 이 흐름을 실행해요.
- Supabase가 일시정지되거나 응답이 없으면 localStorage 값으로 표시하고 계속 쓸 수 있어요.
- **로그아웃하면 기기에 있던 설정으로 돌아가요.** DB 값을 쓰는 동안 바꾼 값은 DB에만 저장하고 localStorage에는 쓰지 않아요(기기 설정과 계정 설정을 섞지 않음).

## 6. localStorage

`username.github.io` 아래의 모든 프로젝트가 localStorage를 함께 쓰기 때문에, 모든 키는 `kbo-calendar:`로 시작해요.

| 키 | 값 예시 | 상태 | 설명 |
| --- | --- | --- | --- |
| `kbo-calendar:teams` | `["KIA","LG","한화"]` | 구현됨 | 개인 모드에서 [저장]한 구단. 10개 모두면 전체, `[]`이면 선택 없음. 키가 없으면 저장한 적 없음(전체로 표시). 비로그인, 또는 계정에 저장하지 않은 경우에 씀 |
| `kbo-calendar:version` | `2` | 구현됨 | 저장 형식 버전. 예전 형식(`teams: []` = 전체)을 한 번 바꾼 뒤 2로 기록 |
| `kbo-calendar:view` | `"cal"` / `"list"` | 구현됨 | 개인 모드 달력 또는 목록 보기 |
| `kbo-calendar:auth` | (Supabase 세션) | 설계 | 로그인 세션. 로그인 유지를 체크하면 localStorage, 아니면 sessionStorage에 같은 키로 저장 |
| `kbo-calendar:remember-me` | `true` / `false` | 설계 | 로그인 유지 체크 상태 |
| `kbo-calendar:sync-dismissed:{사용자ID}` | `true` | 설계 | "계정에 저장할까요?" 알럿에서 아니요를 누른 기록 |
| `kbo-calendar:groups` | `[{"code":"K7M2QX","name":"…","visitedAt":"…"}]` | 설계 | 최근 들어간 그룹 |
| `kbo-calendar:group:{코드}:state` | `{"teams":[…],"view":"cal"}` | 설계 | 그룹 데이터 사본 (첫 화면을 빨리 그리는 용도) |

예전 키 `kbo27-team`, `kbo27-view`는 처음 열 때 새 키로 옮기고 지워요. 예전 형식에서 `teams: []`(전체)로 저장돼 있던 값은 10개 구단 목록으로 바꿔요.

## 7. Supabase 무료 플랜에서 주의할 점

- DB 500MB, 월 데이터 전송 5GB, 월간 사용자 5만 명. API 요청 수에는 제한이 없어요.
- 1주일 동안 아무도 쓰지 않으면 프로젝트가 일시정지돼요. 대시보드에서 다시 켜면 돼요.
- 경기 일정(games.json)은 Supabase가 아니라 GitHub Pages에서 받아요.

## 8. 경기 일기

로그인 회원이 혼자서도 즐길 수 있게, 경기마다 감정 이모지와 짧은 일기를 남기는 기능이에요. DB는 `supabase/migrations/002_game_diaries.sql`.

### 규칙

- **로그인 회원만** 쓸 수 있어요. 비로그인이 [일기]를 누르면 로그인 안내(서버 연결 전에는 "개발 중입니다" 알럿)가 떠요.
- **하루에 일기 하나**예요. 여러 구단을 보는 날 다른 경기의 [일기]를 눌러도 그날 써 둔 일기가 열리고, 일기 창 위쪽에서 어느 경기에 대한 일기인지 바꿀 수 있어요.
- **날짜 제한 없음**: 경기 전·후 언제든 쓰고 고칠 수 있어요. 시즌이 끝난 뒤에도 돼요.
- **나만 봐요**: 일기는 그룹이 아니라 계정에 붙어요. 개인 화면과 그룹 화면 어디서 써도 같은 일기이고, 그룹 화면에서도 **내 일기·이모지만** 보여요. 같은 그룹 멤버도 남의 일기는 볼 수 없어요(`get_group`에도 넣지 않음).
- 그룹에서 보기 전용이거나 가입하지 않은 사람도 로그인했다면 자기 일기는 쓸 수 있어요.

### 감정 이모지

| 코드 | 이모지 | 이름 |
| --- | :-: | --- |
| `joy` | 😆 | 신남 |
| `love` | 🥰 | 행복 |
| `content` | 😌 | 만족 |
| `meh` | 😐 | 그냥저냥 |
| `sorry` | 😥 | 아쉬움 |
| `sad` | 😭 | 슬픔 |
| `angry` | 😡 | 분노 |
| `shock` | 🤯 | 충격 |

이모지는 문자 그대로 저장하지 않고 코드로 저장해요. 이모지를 바꾸거나 기기마다 다르게 보여도 기록이 안전해요.

### 화면

| 위치 | 내용 |
| --- | --- |
| 경기 줄 (선택한 날 경기, 목록 보기) | 오른쪽에 [일기] 버튼. 그날 일기가 있으면 버튼 자리에 내 이모지 |
| 일기 창 | 어느 경기(그날 경기 중 선택) · 이모지 8개 중 하나(필수) · [직관]/[집관] · 좌석(직관일 때만) · 오늘의 MVP · 내용(글자 수 표시) · [삭제] [저장] |
| 달력 칸 | 날짜 숫자 오른쪽 끝에 그날 내 이모지 하나. 구단 칩 선택과 상관없이 보여요 |
| 헤더 | 로그인하면 [내 일기] 버튼 |
| 내 일기 `/kbo-calendar/diary` | 위쪽 요약(작성한 경기 수, 직관 횟수, 감정별 횟수 예: 😆 12 · 😭 5) + 최신순 목록(날짜, 대진, 이모지, 직관 여부, 내용 앞부분). 누르면 일기 창 |

```
달력 칸 예시
┌──────────┐
│ 20    😆 │
│ KIA      │
│ vs 키움  │
└──────────┘
```

### 불러오기

로그인하면 내 일기를 한 번에 받아 와요(하루 하나라 시즌 최대 수백 개, 무료 플랜으로 충분). 비로그인 사용자는 서버 요청이 없어요.

## 9. 하단과 문의하기

- 페이지 맨 아래(고정 아님)에 "© 2026 yidanee39 · 문의하기".
- **문의는 카카오톡 채널 1:1 채팅**으로 받아요. [문의하기]를 누르면 채널 채팅 링크가 새 탭으로 열려요.
  - 사이트는 문의 내용·연락처를 저장하지 않아요. 문의 테이블, 도배 방지, Turnstile이 필요 없어요.
  - 채널 개설과 1:1 채팅은 무료예요. 채팅 가능 시간, 차단은 카카오톡 채널 관리자센터에서 해요.
- 채널 채팅 주소: https://pf.kakao.com/_xmmkDX/chat (`src/components/Footer.jsx`의 `KAKAO_CHANNEL_CHAT_URL`). 비우면 "개발 중입니다" 알림이 떠요.
