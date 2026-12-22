-- 직관 모임: 시간·장소·메모·참여자는 멤버에게만, 참여 취소는 본인만 (docs/DESIGN.md 11장)
-- 007까지 실행한 뒤에 실행하세요. 다시 실행해도 괜찮아요.

begin;

-- 다른 사람의 참여를 취소하는 권한은 없애요. 그룹장도 할 수 없어요.
delete from public.level_permissions where permission = 'participant.remove_any';

drop function if exists public.leave_event(uuid, uuid);

create or replace function public.leave_event(p_event_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := public._require_login();
  v_code text;
begin
  select group_code into v_code from group_events where id = p_event_id;
  if v_code is null then
    raise exception 'event_not_found' using errcode = 'P0001';
  end if;
  perform public._require_permission(v_code, 'participant.self');
  delete from event_participants where event_id = p_event_id and user_id = v_uid;
end;
$$;

-- 그룹 조회. 승인된 멤버가 아니면 직관 모임은 어떤 경기인지, 몇 명인지만 보내요.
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
  v_member boolean;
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
  v_member := coalesce(v_me ->> 'status' = 'approved', false);

  return jsonb_build_object(
    'code', v_group.code,
    'name', v_group.name,
    'state', coalesce((select jsonb_object_agg(key, value) from group_state where group_code = v_code), '{}'::jsonb),
    'members', coalesce((
      select jsonb_agg(jsonb_build_object('nickname', nickname, 'level', level) order by level, nickname)
        from group_members where group_code = v_code and status = 'approved'), '[]'::jsonb),
    'events', coalesce((
      select jsonb_agg(
               jsonb_build_object(
                 'id', e.id, 'game_key', e.game_key, 'capacity', e.capacity,
                 'count', (select count(*) from event_participants p where p.event_id = e.id))
               || case when v_member then jsonb_build_object(
                 'meet_at', e.meet_at, 'meet_place', e.meet_place, 'memo', e.memo,
                 'participants', coalesce((
                   select jsonb_agg(jsonb_build_object('nickname', m.nickname, 'me', p.user_id = auth.uid())
                                    order by p.created_dt)
                     from event_participants p
                     join group_members m on m.group_code = v_code and m.user_id = p.user_id
                    where p.event_id = e.id), '[]'::jsonb))
                 else '{}'::jsonb end
               order by e.game_key)
        from group_events e where e.group_code = v_code), '[]'::jsonb),
    'me', v_me,
    'permissions', coalesce((
      select jsonb_agg(lp.permission)
        from group_members m join level_permissions lp on lp.level = m.level
       where m.group_code = v_code and m.user_id = auth.uid() and m.status = 'approved'), '[]'::jsonb)
  );
end;
$$;

revoke execute on function public.leave_event(uuid) from public, anon, authenticated;
grant execute on function public.leave_event(uuid) to authenticated;
revoke execute on function public.get_group(text) from public;
grant execute on function public.get_group(text) to anon, authenticated;

commit;
