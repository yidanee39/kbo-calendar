-- 회원 탈퇴와 내 그룹 목록 (docs/DESIGN.md 5장 "☰ 메뉴와 회원 탈퇴")
-- 004까지 실행한 뒤에 실행하세요. 다시 실행해도 괜찮아요.

begin;

-- ─────────────────────────────────────────────────────────────
-- 공통 컬럼 트리거 고치기
-- 회원이 지워지면 다른 행의 created_id, updated_id가 null로 바뀌어야 하는데(on delete set null),
-- 예전 트리거는 그 값을 원래대로 되돌려서 없는 회원을 계속 가리켰어요.
-- ─────────────────────────────────────────────────────────────
create or replace function public.set_audit_columns()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    new.created_dt := now();
    new.created_id := auth.uid();
    new.updated_id := auth.uid();
  else
    new.created_dt := old.created_dt;
    if new.created_id is null then
      -- 회원이 지워져서 비우는 경우만 null을 받아들여요. 아니면 원래 값을 지켜요.
      new.created_id := (select p.id from public.profiles p where p.id = old.created_id);
    else
      new.created_id := old.created_id;
    end if;
    new.updated_id := (select p.id from public.profiles p where p.id = auth.uid());
  end if;
  new.updated_dt := now();
  return new;
end;
$$;

-- ─────────────────────────────────────────────────────────────
-- 내 그룹 (승인된 그룹 + 승인 대기 중)
-- ─────────────────────────────────────────────────────────────
create or replace function public.my_groups()
returns table (code varchar, name text, status text, level smallint)
language plpgsql
stable
security definer
set search_path = public
as $$
declare v_uid uuid := public._require_login();
begin
  return query
    select g.code, g.name, m.status, m.level
      from group_members m
      join groups g on g.code = m.group_code
     where m.user_id = v_uid and m.status in ('approved', 'pending')
     order by m.status, g.name nulls last, g.code;
end;
$$;

-- ─────────────────────────────────────────────────────────────
-- 회원 탈퇴: 로그인한 본인만 지울 수 있어요(대상을 받지 않아요).
-- 그룹장인 그룹은 등급이 가장 높은(같으면 먼저 들어온) 멤버에게 넘기고,
-- 남은 멤버가 없으면 그룹을 지워요.
-- auth.users를 지우면 profiles와 개인 설정, 경기기록, 가입 정보, 참여 신청이 함께 지워져요.
-- ─────────────────────────────────────────────────────────────
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := public._require_login();
  v_code varchar(8);
  v_next uuid;
begin
  for v_code in
    select group_code from group_members where user_id = v_uid and level = 1 and status = 'approved'
  loop
    -- 넘기는 동안 다른 변경이 끼어들지 않게 그룹을 잠가요.
    perform 1 from groups g where g.code = v_code for update;
    select m.user_id into v_next
      from group_members m
     where m.group_code = v_code and m.user_id <> v_uid and m.status = 'approved'
     order by m.level, m.created_dt
     limit 1
     for update;
    if v_next is null then
      delete from groups g where g.code = v_code;
    else
      -- 그룹장은 한 명만 있을 수 있어서 먼저 나가고 넘겨요.
      delete from group_members m where m.group_code = v_code and m.user_id = v_uid;
      update group_members m set level = 1 where m.group_code = v_code and m.user_id = v_next;
    end if;
  end loop;

  delete from auth.users u where u.id = v_uid;
end;
$$;

revoke execute on function public.my_groups() from public, anon, authenticated;
revoke execute on function public.delete_my_account() from public, anon, authenticated;
grant execute on function public.my_groups() to authenticated;
grant execute on function public.delete_my_account() to authenticated;

commit;
