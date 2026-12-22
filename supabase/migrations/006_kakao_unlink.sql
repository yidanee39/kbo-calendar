-- 회원 탈퇴할 때 카카오와의 연결도 끊기 (docs/DESIGN.md 5장 "☰ 메뉴와 회원 탈퇴")
-- 005까지 실행한 뒤에 실행하세요. 다시 실행해도 괜찮아요.
--
-- 카카오 어드민 키는 여기에 쓰지 마세요. 이 저장소는 누구나 볼 수 있어요.
-- Supabase 대시보드의 Vault에 이름 kakao_admin_key로 넣어 두면 함수가 꺼내 써요.
-- 키가 없거나 카카오가 응답하지 않아도 탈퇴는 되고, 화면에서 직접 끊는 방법을 안내해요.

create extension if not exists http with schema extensions;

begin;

-- 카카오 연결 끊기. 성공하면(이미 끊긴 경우 포함) true. 오류를 던지지 않아요.
create or replace function public._kakao_unlink(p_kakao_id text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_key text;
  v_res record;
begin
  if p_kakao_id is null or p_kakao_id !~ '^\d+$' then
    return false;
  end if;
  select btrim(s.decrypted_secret, E' \t\r\n') into v_key from vault.decrypted_secrets s where s.name = 'kakao_admin_key' limit 1;
  if coalesce(v_key, '') = '' then
    raise warning 'kakao unlink: vault에 kakao_admin_key가 없어요';
    return false;
  end if;

  select r.status, r.content into v_res
    from extensions.http((
      'POST',
      'https://kapi.kakao.com/v1/user/unlink',
      array[('Authorization', 'KakaoAK ' || v_key)::extensions.http_header],
      'application/x-www-form-urlencoded;charset=utf-8',
      'target_id_type=user_id&target_id=' || p_kakao_id
    )::extensions.http_request) r;

  -- -101: 앱과 연결되지 않은 사용자(이미 끊음)
  if v_res.status = 200 or (v_res.status = 400 and v_res.content ~ '"code"\s*:\s*-101\M') then
    return true;
  end if;
  raise warning 'kakao unlink: status %, %', v_res.status, left(v_res.content, 200);
  return false;
exception when others then
  raise warning 'kakao unlink: %', sqlerrm;
  return false;
end;
$$;

-- 돌려주는 값이 생겨서(void → jsonb) 지우고 다시 만들어요.
drop function if exists public.delete_my_account();

-- 회원 탈퇴: 로그인한 본인만 지울 수 있어요. 규칙은 005_account.sql과 같아요.
-- 돌려주는 값: { "kakao_unlinked": true | false }
create function public.delete_my_account()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := public._require_login();
  v_code varchar(8);
  v_next uuid;
  v_kakao_id text;
begin
  -- 지우기 전에 카카오 회원번호를 챙겨요.
  select i.provider_id into v_kakao_id
    from auth.identities i where i.user_id = v_uid and i.provider = 'kakao' limit 1;

  for v_code in
    select group_code from group_members where user_id = v_uid and level = 1 and status = 'approved'
  loop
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
      delete from group_members m where m.group_code = v_code and m.user_id = v_uid;
      update group_members m set level = 1 where m.group_code = v_code and m.user_id = v_next;
    end if;
  end loop;

  delete from auth.users u where u.id = v_uid;

  -- 되돌릴 수 없는 일이라 우리 쪽을 다 지운 뒤 마지막에 해요.
  return jsonb_build_object('kakao_unlinked', public._kakao_unlink(v_kakao_id));
end;
$$;

revoke execute on function public._kakao_unlink(text) from public, anon, authenticated;
revoke execute on function public.delete_my_account() from public, anon, authenticated;
grant execute on function public.delete_my_account() to authenticated;

commit;
