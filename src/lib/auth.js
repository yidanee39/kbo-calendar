import { useEffect, useState } from "react";
import { BACKEND_READY, getSupabase, hasStoredSession, setRememberMe } from "./supabase.js";

export const DEV_MESSAGE = "개발 중입니다.";
export const devAlert = () => alert(DEV_MESSAGE);

// 로그인 상태. 기기에 세션이 없으면 서버에 묻지 않고 바로 "로그인 안 됨"으로 끝나요.
// checking: 세션을 확인하는 중(이때는 개인 설정을 정하지 않고 기다려요)
export function useAuth() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(() => BACKEND_READY && hasStoredSession());

  useEffect(() => {
    if (!checking) return undefined;
    let unsubscribe = () => {};
    let alive = true;
    getSupabase().then(async (sb) => {
      if (!alive) return;
      if (!sb) {
        setChecking(false);
        return;
      }
      const { data, error } = await sb.auth.getSession();
      if (!alive) return;
      if (error) console.warn("로그인 세션을 확인하지 못했어요", error);
      reportLoginError();
      setUser(data.session?.user ?? null);
      setChecking(false);
      const { data: sub } = sb.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
      unsubscribe = () => sub.subscription.unsubscribe();
    });
    return () => {
      alive = false;
      unsubscribe();
    };
    // 처음 한 번만 확인해요
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { user, checking };
}

// 카카오 로그인에서 돌아왔는데 실패했으면(주소에 error가 붙어 옴) 이유를 알려 주고 주소를 정리해요.
function reportLoginError() {
  try {
    const params = new URLSearchParams(location.search + "&" + location.hash.slice(1));
    const msg = params.get("error_description") || params.get("error");
    if (!msg) return;
    console.warn("카카오 로그인 실패", msg);
    alert(`로그인하지 못했어요.\n${msg}`);
    history.replaceState(null, "", location.pathname);
  } catch {
    /* ignore */
  }
}

// 카카오 로그인. 로그인 유지 체크 상태를 먼저 저장한 뒤 카카오 페이지로 이동해요.
// returnTo: 로그인 뒤 돌아올 주소. 없으면 지금 화면으로 돌아와요.
export async function signInWithKakao(remember, returnTo = null) {
  setRememberMe(remember);
  if (!BACKEND_READY) {
    devAlert();
    return;
  }
  const sb = await getSupabase();
  if (!sb) {
    devAlert();
    return;
  }
  await sb.auth.signInWithOAuth({
    provider: "kakao",
    options: {
      redirectTo: returnTo ? location.origin + returnTo : location.href.split("?")[0],
      // Supabase는 닉네임·사진·이메일 동의항목(scope)을 늘 붙여 보내요. 그러면 이미 가입한 사람이
      // 다시 로그인할 때 선택 항목이 "필수"로 표시되고, "사용 안 함"인 항목은 KOE205 오류가 나요.
      // 빈 값으로 덮어써서 막아요.
      queryParams: { scope: "" },
    },
  });
}

// local: 탈퇴한 뒤처럼 서버에 계정이 없을 때, 이 기기의 세션만 지워요.
export async function signOut({ local = false } = {}) {
  const sb = await getSupabase();
  await sb?.auth.signOut(local ? { scope: "local" } : undefined);
}
