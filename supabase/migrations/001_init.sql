-- KBO 캘린더 그룹 기능 초기 스키마 (docs/DESIGN.md 3~4장)
-- Supabase 대시보드 → SQL Editor에 통째로 붙여 넣고 실행하세요. 한 번만 실행하면 돼요.

create extension if not exists pgcrypto;

-- ─────────────────────────────────────────────────────────────
-- 공통 컬럼: created_dt, created_id, updated_dt, updated_id
-- 트리거가 채우고, 앱이 보낸 값은 무시해요.
-- ─────────────────────────────────────────────────────────────
create or replace function public.set_audit_columns()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    new.created_dt := now();
    new.created_id := auth.uid();
  else
    new.created_dt := old.created_dt;
    new.created_id := old.created_id;
  end if;
  new.updated_dt := now();
  new.updated_id := auth.uid();
  return new;
end;
$$;

-- ─────────────────────────────────────────────────────────────
-- 테이블
-- ─────────────────────────────────────────────────────────────

-- 로그인 사용자. 카카오 고유 ID와 연결된 Supabase 사용자 ID만 저장해요.
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  created_dt  timestamptz not null default now(),
  created_id  uuid,
  updated_dt  timestamptz not null default now(),
  updated_id  uuid
);

-- 이제 profiles가 있으니 다른 테이블의 created_id, updated_id가 profiles를 가리킬 수 있어요.
alter table public.profiles
  add constraint profiles_created_id_fkey foreign key (created_id) references public.profiles (id) on delete set null,
  add constraint profiles_updated_id_fkey foreign key (updated_id) references public.profiles (id) on delete set null;

create table public.member_levels (
  level        smallint primary key check (level between 1 and 9),
  name         text not null,
  description  text,
  sort_order   smallint not null,
  created_dt   timestamptz not null default now(),
  created_id   uuid references public.profiles (id) on delete set null,
  updated_dt   timestamptz not null default now(),
  updated_id   uuid references public.profiles (id) on delete set null
);

create table public.level_permissions (
  level       smallint not null references public.member_levels (level) on delete cascade,
  permission  text not null,
  created_dt  timestamptz not null default now(),
  created_id  uuid references public.profiles (id) on delete set null,
  updated_dt  timestamptz not null default now(),
  updated_id  uuid references public.profiles (id) on delete set null,
  primary key (level, permission)
);

create table public.groups (
  code        varchar(8) primary key check (code ~ '^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6,8}$'),
  name        text check (char_length(name) <= 30),
  created_dt  timestamptz not null default now(),
  created_id  uuid references public.profiles (id) on delete set null,
  updated_dt  timestamptz not null default now(),
  updated_id  uuid references public.profiles (id) on delete set null
);

create table public.user_settings (
  user_id     uuid not null references public.profiles (id) on delete cascade,
  key         text not null check (key in ('teams', 'view')),
  value       jsonb not null,
  created_dt  timestamptz not null default now(),
  created_id  uuid references public.profiles (id) on delete set null,
  updated_dt  timestamptz not null default now(),
  updated_id  uuid references public.profiles (id) on delete set null,
  primary key (user_id, key)
);

create table public.group_members (
  group_code  varchar(8) not null references public.groups (code) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  nickname    text not null check (char_length(btrim(nickname)) between 1 and 20),
  status      text not null check (status in ('pending', 'approved', 'rejected')),
  level       smallint references public.member_levels (level),
  created_dt  timestamptz not null default now(),
  created_id  uuid references public.profiles (id) on delete set null,
  updated_dt  timestamptz not null default now(),
  updated_id  uuid references public.profiles (id) on delete set null,
  primary key (group_code, user_id),
  -- 승인된 멤버만 등급이 있어요.
  check ((status = 'approved') = (level is not null))
);

-- 그룹당 그룹장(1등급)은 한 명
create unique index group_members_one_owner on public.group_members (group_code) where level = 1;
create index group_members_user on public.group_members (user_id);

create table public.group_state (
  group_code  varchar(8) not null references public.groups (code) on delete cascade,
  key         text not null check (key in ('teams', 'view')),
  value       jsonb not null,
  created_dt  timestamptz not null default now(),
  created_id  uuid references public.profiles (id) on delete set null,
  updated_dt  timestamptz not null default now(),
  updated_id  uuid references public.profiles (id) on delete set null,
  primary key (group_code, key)
);

create table public.group_events (
  id          uuid primary key default gen_random_uuid(),
  group_code  varchar(8) not null references public.groups (code) on delete cascade,
  game_key    text not null check (game_key ~ '^\d{4}-\d{2}-\d{2}-[^-]+-[^-]+(-2)?$'),  -- -2: 더블헤더 2차전
  meet_at     timestamptz,
  meet_place  text check (char_length(meet_place) <= 50),
  capacity    smallint not null check (capacity >= 1),
  memo        text check (char_length(memo) <= 200),
  created_dt  timestamptz not null default now(),
  created_id  uuid references public.profiles (id) on delete set null,
  updated_dt  timestamptz not null default now(),
  updated_id  uuid references public.profiles (id) on delete set null,
  -- 경기당 일정은 하나
  unique (group_code, game_key)
);

create table public.event_participants (
  event_id    uuid not null references public.group_events (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  created_dt  timestamptz not null default now(),
  created_id  uuid references public.profiles (id) on delete set null,
  updated_dt  timestamptz not null default now(),
  updated_id  uuid references public.profiles (id) on delete set null,
  primary key (event_id, user_id)
);
create index event_participants_user on public.event_participants (user_id);

-- 공통 컬럼 트리거를 모든 테이블에 연결
do $$
declare t text;
begin
  foreach t in array array['profiles','member_levels','level_permissions','groups','user_settings',
                           'group_members','group_state','group_events','event_participants']
  loop
    execute format(
      'create trigger %I before insert or update on public.%I
         for each row execute function public.set_audit_columns()', t || '_audit', t);
  end loop;
end;
$$;

-- 카카오로 처음 로그인하면 profiles 행을 만들어요.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─────────────────────────────────────────────────────────────
-- 기본 데이터: 등급과 권한 (docs/DESIGN.md 2장)
-- ─────────────────────────────────────────────────────────────
insert into public.member_levels (level, name, description, sort_order) values
  (1, '그룹장', '모든 권한', 1),
  (2, '매니저', '공유 구단·보기 변경, 직관 일정 관리, 가입 승인, 낮은 등급 내보내기', 2),
  (3, '정회원', '직관 일정 참여 신청·취소', 3),
  (4, '준회원', '직관 일정 참여 신청·취소. 가입 승인 시 기본 등급', 4);

insert into public.level_permissions (level, permission) values
  (1, 'group.manage'),
  (1, 'group.state'),             (2, 'group.state'),
  (1, 'member.change_level'),
  (1, 'member.approve'),          (2, 'member.approve'),
  (1, 'member.remove'),           (2, 'member.remove'),
  (1, 'event.write'),             (2, 'event.write'),
  (1, 'participant.remove_any'),  (2, 'participant.remove_any'),
  (1, 'participant.self'),        (2, 'participant.self'),
  (3, 'participant.self'),        (4, 'participant.self');

-- ─────────────────────────────────────────────────────────────
-- RLS: 모든 테이블을 잠그고, 그룹 데이터는 아래 함수로만 읽고 써요.
-- ─────────────────────────────────────────────────────────────
alter table public.profiles            enable row level security;
alter table public.member_levels       enable row level security;
alter table public.level_permissions   enable row level security;
alter table public.groups              enable row level security;
alter table public.user_settings       enable row level security;
alter table public.group_members       enable row level security;
alter table public.group_state         enable row level security;
alter table public.group_events        enable row level security;
alter table public.event_participants  enable row level security;

create policy "본인 프로필 조회" on public.profiles
  for select to authenticated using (id = auth.uid());

create policy "등급표 조회" on public.member_levels
  for select to anon, authenticated using (true);
create policy "등급별 권한 조회" on public.level_permissions
  for select to anon, authenticated using (true);

create policy "본인 설정 조회" on public.user_settings
  for select to authenticated using (user_id = auth.uid());
create policy "본인 설정 추가" on public.user_settings
  for insert to authenticated with check (user_id = auth.uid());
create policy "본인 설정 수정" on public.user_settings
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "본인 설정 삭제" on public.user_settings
  for delete to authenticated using (user_id = auth.uid());

-- groups, group_members, group_state, group_events, event_participants에는 정책이 없어요.
-- 즉 직접 조회·수정은 모두 막히고, 아래 security definer 함수로만 접근해요.

-- ─────────────────────────────────────────────────────────────
-- 도우미 함수
-- ─────────────────────────────────────────────────────────────

-- 오류 코드는 앱(src/lib/api.js)이 한국어 안내로 바꿔요.
create or replace function public._require_login()
returns uuid
language plpgsql
stable
as $$
declare uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'login_required' using errcode = 'P0001';
  end if;
  return uid;
end;
$$;

create or replace function public._norm_code(p_code text)
returns text
language sql
immutable
as $$ select upper(btrim(coalesce(p_code, ''))) $$;

-- 내 등급 (승인된 멤버가 아니면 null)
create or replace function public._my_level(p_code text)
returns smallint
language sql
stable
security definer
set search_path = public
as $$
  select level from group_members
   where group_code = public._norm_code(p_code) and user_id = auth.uid() and status = 'approved'
$$;

-- 권한 검사. 등급 숫자 대신 level_permissions 표를 봐요.
create or replace function public.has_permission(p_code text, p_permission text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
      from group_members m
      join level_permissions lp on lp.level = m.level
     where m.group_code = public._norm_code(p_code)
       and m.user_id = auth.uid()
       and m.status = 'approved'
       and lp.permission = p_permission
  )
$$;

create or replace function public._require_permission(p_code text, p_permission text)
returns void
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  perform public._require_login();
  if not public.has_permission(p_code, p_permission) then
    raise exception 'forbidden' using errcode = 'P0001';
  end if;
end;
$$;

create or replace function public._valid_state(p_key text, p_value jsonb)
returns boolean
language sql
immutable
as $$
  select case p_key
    when 'teams' then jsonb_typeof(p_value) = 'array' and jsonb_array_length(p_value) <= 10
    when 'view'  then p_value in ('"cal"'::jsonb, '"list"'::jsonb)
    else false
  end
$$;

-- ─────────────────────────────────────────────────────────────
-- 그룹 조회 (비로그인도 가능)
-- ─────────────────────────────────────────────────────────────
create or replace function public.get_group(p_code text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_code text := public._norm_code(p_code);
  v_group groups%rowtype;
  v_me jsonb;
begin
  select * into v_group from groups where code = v_code;
  if not found then
    return null;
  end if;

  if auth.uid() is not null then
    select jsonb_build_object('status', m.status, 'level', m.level, 'nickname', m.nickname)
      into v_me
      from group_members m
     where m.group_code = v_code and m.user_id = auth.uid();
  end if;

  return jsonb_build_object(
    'code', v_group.code,
    'name', v_group.name,
    'state', coalesce((select jsonb_object_agg(key, value) from group_state where group_code = v_code), '{}'::jsonb),
    'members', coalesce((
      select jsonb_agg(jsonb_build_object('nickname', nickname, 'level', level) order by level, nickname)
        from group_members where group_code = v_code and status = 'approved'), '[]'::jsonb),
    'events', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', e.id, 'game_key', e.game_key, 'meet_at', e.meet_at, 'meet_place', e.meet_place,
               'capacity', e.capacity, 'memo', e.memo,
               'participants', coalesce((
                 select jsonb_agg(jsonb_build_object('nickname', m.nickname, 'me', p.user_id = auth.uid())
                                  order by p.created_dt)
                   from event_participants p
                   join group_members m on m.group_code = v_code and m.user_id = p.user_id
                  where p.event_id = e.id), '[]'::jsonb)
             ) order by e.game_key)
        from group_events e where e.group_code = v_code), '[]'::jsonb),
    'me', v_me,
    'permissions', coalesce((
      select jsonb_agg(lp.permission)
        from group_members m join level_permissions lp on lp.level = m.level
       where m.group_code = v_code and m.user_id = auth.uid() and m.status = 'approved'), '[]'::jsonb)
  );
end;
$$;

-- ─────────────────────────────────────────────────────────────
-- 그룹 생성·수정·삭제
-- ─────────────────────────────────────────────────────────────
create or replace function public.create_group(p_name text, p_nickname text, p_state jsonb default '{}'::jsonb)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  c_length constant int := 6;  -- 그룹코드 자릿수 (6~8)
  c_chars  constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  v_uid uuid := public._require_login();
  v_code text;
  v_key text;
  i int;
begin
  if (select count(*) from group_members where user_id = v_uid and level = 1) >= 5 then
    raise exception 'group_limit' using errcode = 'P0001';
  end if;

  for attempt in 1..10 loop
    v_code := '';
    for i in 1..c_length loop
      v_code := v_code || substr(c_chars, 1 + floor(random() * length(c_chars))::int, 1);
    end loop;
    begin
      insert into groups (code, name) values (v_code, nullif(btrim(p_name), ''));
      exit;
    exception when unique_violation then
      v_code := null;
    end;
  end loop;
  if v_code is null then
    raise exception 'code_generation_failed' using errcode = 'P0001';
  end if;

  insert into group_members (group_code, user_id, nickname, status, level)
  values (v_code, v_uid, btrim(p_nickname), 'approved', 1);

  for v_key in select jsonb_object_keys(coalesce(p_state, '{}'::jsonb)) loop
    if public._valid_state(v_key, p_state -> v_key) then
      insert into group_state (group_code, key, value) values (v_code, v_key, p_state -> v_key);
    end if;
  end loop;

  return v_code;
end;
$$;

create or replace function public.update_group(p_code text, p_name text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public._require_permission(p_code, 'group.manage');
  update groups set name = nullif(btrim(p_name), '') where code = public._norm_code(p_code);
end;
$$;

create or replace function public.delete_group(p_code text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public._require_permission(p_code, 'group.manage');
  delete from groups where code = public._norm_code(p_code);
end;
$$;

create or replace function public.set_state(p_code text, p_key text, p_value jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public._require_permission(p_code, 'group.state');
  if not public._valid_state(p_key, p_value) then
    raise exception 'invalid_value' using errcode = 'P0001';
  end if;
  insert into group_state (group_code, key, value)
  values (public._norm_code(p_code), p_key, p_value)
  on conflict (group_code, key) do update set value = excluded.value;
end;
$$;

-- ─────────────────────────────────────────────────────────────
-- 가입 신청과 멤버 관리
-- ─────────────────────────────────────────────────────────────
create or replace function public.request_join(p_code text, p_nickname text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := public._require_login();
  v_code text := public._norm_code(p_code);
  v_status text;
begin
  if not exists (select 1 from groups where code = v_code) then
    raise exception 'group_not_found' using errcode = 'P0001';
  end if;

  select status into v_status from group_members where group_code = v_code and user_id = v_uid;
  if v_status = 'approved' then
    raise exception 'already_member' using errcode = 'P0001';
  elsif v_status = 'pending' then
    raise exception 'already_requested' using errcode = 'P0001';
  elsif v_status = 'rejected' then
    update group_members set status = 'pending', nickname = btrim(p_nickname)
     where group_code = v_code and user_id = v_uid;
  else
    insert into group_members (group_code, user_id, nickname, status)
    values (v_code, v_uid, btrim(p_nickname), 'pending');
  end if;
end;
$$;

-- 1·2등급용 멤버 목록 (신청 중 + 승인된 멤버)
create or replace function public.list_members(p_code text)
returns table (user_id uuid, nickname text, status text, level smallint, requested_dt timestamptz)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  perform public._require_permission(p_code, 'member.approve');
  return query
    select m.user_id, m.nickname, m.status, m.level, m.created_dt
      from group_members m
     where m.group_code = public._norm_code(p_code) and m.status in ('pending', 'approved')
     order by m.status desc, m.level nulls last, m.created_dt;
end;
$$;

create or replace function public.decide_join(p_code text, p_user uuid, p_approve boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public._require_permission(p_code, 'member.approve');
  update group_members
     set status = case when p_approve then 'approved' else 'rejected' end,
         level  = case when p_approve then 4 else null end
   where group_code = public._norm_code(p_code) and user_id = p_user and status = 'pending';
  if not found then
    raise exception 'request_not_found' using errcode = 'P0001';
  end if;
end;
$$;

-- 등급 변경은 2~4 사이에서만. 그룹장(1)은 바꾸거나 넘길 수 없어요.
create or replace function public.change_level(p_code text, p_user uuid, p_level smallint)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public._require_permission(p_code, 'member.change_level');
  if p_level not between 2 and 4 or p_user = auth.uid() then
    raise exception 'invalid_value' using errcode = 'P0001';
  end if;
  update group_members set level = p_level
   where group_code = public._norm_code(p_code) and user_id = p_user and status = 'approved' and level <> 1;
  if not found then
    raise exception 'member_not_found' using errcode = 'P0001';
  end if;
end;
$$;

-- 자기보다 낮은 등급(숫자가 큰)만 내보낼 수 있어요. 그 사람의 참여 신청도 함께 지워요.
create or replace function public.remove_member(p_code text, p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := public._norm_code(p_code);
  v_my smallint;
  v_target smallint;
begin
  perform public._require_permission(v_code, 'member.remove');
  v_my := public._my_level(v_code);
  select level into v_target from group_members where group_code = v_code and user_id = p_user and status = 'approved';
  if v_target is null then
    raise exception 'member_not_found' using errcode = 'P0001';
  end if;
  if v_target <= v_my then
    raise exception 'forbidden' using errcode = 'P0001';
  end if;

  delete from event_participants p
   using group_events e
   where p.event_id = e.id and e.group_code = v_code and p.user_id = p_user;
  delete from group_members where group_code = v_code and user_id = p_user;
end;
$$;

-- ─────────────────────────────────────────────────────────────
-- 직관 일정과 참여 신청 (화면은 나중에 만들어요)
-- ─────────────────────────────────────────────────────────────
create or replace function public.upsert_event(
  p_code text, p_game_key text, p_capacity smallint,
  p_meet_at timestamptz default null, p_meet_place text default null, p_memo text default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := public._norm_code(p_code);
  v_id uuid;
begin
  perform public._require_permission(v_code, 'event.write');

  select id into v_id from group_events where group_code = v_code and game_key = p_game_key for update;
  if v_id is not null
     and (select count(*) from event_participants where event_id = v_id) > p_capacity then
    raise exception 'capacity_below_participants' using errcode = 'P0001';
  end if;

  insert into group_events (group_code, game_key, capacity, meet_at, meet_place, memo)
  values (v_code, p_game_key, p_capacity, p_meet_at, nullif(btrim(p_meet_place), ''), nullif(btrim(p_memo), ''))
  on conflict (group_code, game_key) do update
     set capacity = excluded.capacity, meet_at = excluded.meet_at,
         meet_place = excluded.meet_place, memo = excluded.memo
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.delete_event(p_event_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare v_code text;
begin
  select group_code into v_code from group_events where id = p_event_id;
  if v_code is null then
    raise exception 'event_not_found' using errcode = 'P0001';
  end if;
  perform public._require_permission(v_code, 'event.write');
  delete from group_events where id = p_event_id;
end;
$$;

-- 정원 확인: 일정 행을 잠근 뒤 세기 때문에 동시에 눌러도 정원을 넘지 않아요.
create or replace function public.join_event(p_event_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := public._require_login();
  v_event group_events%rowtype;
begin
  select * into v_event from group_events where id = p_event_id for update;
  if not found then
    raise exception 'event_not_found' using errcode = 'P0001';
  end if;
  perform public._require_permission(v_event.group_code, 'participant.self');

  if exists (select 1 from event_participants where event_id = p_event_id and user_id = v_uid) then
    return;
  end if;
  if (select count(*) from event_participants where event_id = p_event_id) >= v_event.capacity then
    raise exception 'event_full' using errcode = 'P0001';
  end if;
  insert into event_participants (event_id, user_id) values (p_event_id, v_uid);
end;
$$;

-- p_user를 비우면 본인 취소, 다른 사람이면 participant.remove_any 권한이 필요해요.
create or replace function public.leave_event(p_event_id uuid, p_user uuid default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := public._require_login();
  v_target uuid := coalesce(p_user, v_uid);
  v_code text;
begin
  select group_code into v_code from group_events where id = p_event_id;
  if v_code is null then
    raise exception 'event_not_found' using errcode = 'P0001';
  end if;
  perform public._require_permission(
    v_code, case when v_target = v_uid then 'participant.self' else 'participant.remove_any' end);
  delete from event_participants where event_id = p_event_id and user_id = v_target;
end;
$$;

-- ─────────────────────────────────────────────────────────────
-- 실행 권한: 기본으로 열린 권한을 닫고 필요한 것만 열어요.
-- ─────────────────────────────────────────────────────────────
revoke execute on all functions in schema public from public, anon, authenticated;

-- 새 Supabase 프로젝트는 public 테이블을 Data API에 자동으로 열지 않아요. 앱이 직접 읽고 쓰는 테이블만 명시해서 열어요(행 단위 권한은 RLS가 지켜요).
grant select on public.profiles, public.member_levels, public.level_permissions to authenticated;
grant select, insert, update, delete on public.user_settings to authenticated;
grant execute on function public.get_group(text) to anon, authenticated;
grant execute on function public.has_permission(text, text) to authenticated;
grant execute on function public.create_group(text, text, jsonb) to authenticated;
grant execute on function public.update_group(text, text) to authenticated;
grant execute on function public.delete_group(text) to authenticated;
grant execute on function public.set_state(text, text, jsonb) to authenticated;
grant execute on function public.request_join(text, text) to authenticated;
grant execute on function public.list_members(text) to authenticated;
grant execute on function public.decide_join(text, uuid, boolean) to authenticated;
grant execute on function public.change_level(text, uuid, smallint) to authenticated;
grant execute on function public.remove_member(text, uuid) to authenticated;
grant execute on function public.upsert_event(text, text, smallint, timestamptz, text, text) to authenticated;
grant execute on function public.delete_event(uuid) to authenticated;
grant execute on function public.join_event(uuid) to authenticated;
grant execute on function public.leave_event(uuid, uuid) to authenticated;
