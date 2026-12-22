-- 별명 바꾸기, 그룹 이름은 만든 뒤에 못 바꾸게 (docs/DESIGN.md 2장)
-- 006까지 실행한 뒤에 실행하세요. 다시 실행해도 괜찮아요.

begin;

-- 그룹 이름은 만들 때만 정해요.
drop function if exists public.update_group(text, text);

-- 다른 멤버의 별명을 바꿀 수 있는 등급: 그룹장. 본인 별명은 등급과 상관없이 바꿀 수 있어요.
insert into public.level_permissions (level, permission) values (1, 'member.rename')
on conflict (level, permission) do nothing;

create or replace function public.rename_member(p_code text, p_user uuid, p_nickname text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := public._require_login();
  v_name text := btrim(coalesce(p_nickname, ''));
begin
  if p_user is distinct from v_uid then
    perform public._require_permission(p_code, 'member.rename');
  end if;
  if char_length(v_name) not between 1 and 20 then
    raise exception 'invalid_value' using errcode = 'P0001';
  end if;
  update group_members set nickname = v_name
   where group_code = public._norm_code(p_code) and user_id = p_user and status = 'approved';
  if not found then
    raise exception 'member_not_found' using errcode = 'P0001';
  end if;
end;
$$;

revoke execute on function public.rename_member(text, uuid, text) from public, anon, authenticated;
grant execute on function public.rename_member(text, uuid, text) to authenticated;

commit;
