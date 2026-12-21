-- 경기 일기 (docs/DESIGN.md 8장)
-- 001_init.sql을 실행한 뒤에 실행하세요.
--
-- - 로그인 회원 전용, 하루에 하나
-- - 날짜 제한 없음: 경기 전·후 언제든 쓰고 고칠 수 있어요
-- - 본인 것만 보고 쓸 수 있어요. 그룹 멤버도 남의 일기는 못 봐요(get_group에도 넣지 않음)

create table public.game_diaries (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  game_key    text not null check (game_key ~ '^\d{4}-\d{2}-\d{2}-[^-]+-[^-]+(-2)?$'),  -- -2: 더블헤더 2차전
  game_date   date not null,
  mood        text not null check (mood in ('joy', 'love', 'content', 'meh', 'sorry', 'sad', 'angry', 'shock')),
  watched     text check (watched in ('stadium', 'tv')),
  seat        text check (char_length(seat) <= 50),
  mvp         text check (char_length(mvp) <= 20),
  content     text check (char_length(content) <= 1000),
  created_dt  timestamptz not null default now(),
  created_id  uuid references public.profiles (id) on delete set null,
  updated_dt  timestamptz not null default now(),
  updated_id  uuid references public.profiles (id) on delete set null,
  -- 하루에 일기 하나
  -- game_key는 원래 편성 날짜를 담고 있어서, 연기된 경기는 game_date(실제 경기한 날)와 다를 수 있어요.
  unique (user_id, game_date)
);

create trigger game_diaries_audit
  before insert or update on public.game_diaries
  for each row execute function public.set_audit_columns();

alter table public.game_diaries enable row level security;

create policy "본인 일기 조회" on public.game_diaries
  for select to authenticated using (user_id = auth.uid());
create policy "본인 일기 작성" on public.game_diaries
  for insert to authenticated with check (user_id = auth.uid());
create policy "본인 일기 수정" on public.game_diaries
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "본인 일기 삭제" on public.game_diaries
  for delete to authenticated using (user_id = auth.uid());

-- 비로그인(anon)은 아무것도 못 해요.
revoke all on public.game_diaries from anon;
-- Data API 자동 노출이 꺼진 새 프로젝트에서도 쓸 수 있게 로그인 사용자에게만 명시해서 열어요(본인 행만: RLS).
grant select, insert, update, delete on public.game_diaries to authenticated;
