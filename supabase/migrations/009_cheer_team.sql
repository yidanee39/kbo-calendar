-- 경기기록에 응원한 팀 추가: 직관 승률 계산용 (docs/DESIGN.md 8장)
-- 008까지 실행한 뒤에 실행하세요. 다시 실행해도 괜찮아요. 이미 쓴 기록은 그대로 남아요.
-- 새 화면은 이 칸에 저장하므로, main에 올리기 전에 먼저 실행하세요.

begin;

-- 구단 이름 또는 'none'(중립). 집관이거나 예전 기록이면 null
alter table public.game_diaries add column if not exists cheer_team text;
alter table public.game_diaries drop constraint if exists game_diaries_cheer_team_check;
alter table public.game_diaries add constraint game_diaries_cheer_team_check
  check (cheer_team in ('LG', '두산', 'SSG', '삼성', 'NC', 'KT', '롯데', 'KIA', '한화', '키움', 'none'));

commit;

-- Data API가 새 칸을 바로 알아보게 해요.
notify pgrst, 'reload schema';
