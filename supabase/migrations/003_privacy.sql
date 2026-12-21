-- 003 개인정보 덜어내기
--
-- 카카오 로그인 때 Supabase가 카카오에서 받은 닉네임·프로필 사진·이메일을
-- 로그인 기록(auth.users, auth.identities)에 그대로 남겨요. 이 사이트는 회원을 구분하는 번호만 쓰므로,
-- 저장하기 직전에 그 번호들만 남기고 나머지를 지워요. 로그인할 때마다(정보 갱신 때도) 다시 지워요.
--
-- 남기는 값: sub, provider_id(카카오 회원번호), iss(어느 서비스의 로그인인지)

create or replace function public.strip_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.raw_user_meta_data := jsonb_strip_nulls(jsonb_build_object(
    'sub',         new.raw_user_meta_data -> 'sub',
    'provider_id', new.raw_user_meta_data -> 'provider_id',
    'iss',         new.raw_user_meta_data -> 'iss'
  ));
  new.email := null;
  return new;
end;
$$;

drop trigger if exists strip_user_profile on auth.users;
create trigger strip_user_profile
  before insert or update on auth.users
  for each row execute function public.strip_user_profile();

create or replace function public.strip_identity_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.identity_data := jsonb_strip_nulls(jsonb_build_object(
    'sub',         new.identity_data -> 'sub',
    'provider_id', new.identity_data -> 'provider_id',
    'iss',         new.identity_data -> 'iss'
  ));
  return new;
end;
$$;

drop trigger if exists strip_identity_profile on auth.identities;
create trigger strip_identity_profile
  before insert or update on auth.identities
  for each row execute function public.strip_identity_profile();

revoke execute on function public.strip_user_profile() from public, anon, authenticated;
revoke execute on function public.strip_identity_profile() from public, anon, authenticated;

-- 이미 로그인해 본 사람이 있으면 지금 한 번 정리해요(트리거가 값을 덜어 내요).
update auth.users set raw_user_meta_data = raw_user_meta_data;
update auth.identities set identity_data = identity_data;
