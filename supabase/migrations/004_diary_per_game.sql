-- 경기기록을 "하루에 하나"에서 "경기당 하나"로 바꿔요 (docs/DESIGN.md 8장)
-- 003까지 실행한 뒤에 한 번 실행하세요. 이미 쓴 기록은 그대로 남아요.
--
-- 새 화면은 (user_id, game_key)로 저장해요. 예전 화면은 이 스크립트를 실행하면 저장이 안 되니,
-- main에 새 화면을 올리는 때에 맞춰 실행하세요.

begin;

-- 하루에 하나 제한을 없애요.
alter table public.game_diaries drop constraint if exists game_diaries_user_id_game_date_key;

-- 경기당 하나. 더블헤더는 경기마다 game_key가 달라서 따로 쓸 수 있어요.
alter table public.game_diaries
  add constraint game_diaries_user_id_game_key_key unique (user_id, game_key);

commit;
