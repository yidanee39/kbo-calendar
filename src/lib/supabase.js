import { STORAGE_PREFIX, readLocal, writeLocal } from "./storage.js";

// ─────────────────────────────────────────────────────────────
// 서버(Supabase) 연결 스위치
//
// 지금은 꺼져 있어요(false). 연결하는 날 할 일:
//   1. npm install @supabase/supabase-js
//   2. .env.local에 VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY 넣기 (.env.example 참고)
//   3. 아래 loadClient() 안의 주석 풀기
//   4. BACKEND_READY를 true로
// 꺼져 있는 동안 getSupabase()는 null을 돌려주고, 그룹 생성·로그인 버튼은 "개발 중" 알럿을 띄워요.
// ─────────────────────────────────────────────────────────────
export const BACKEND_READY = false;

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Supabase가 로그인 세션을 저장하는 키 (실제 키: kbo-calendar:auth)
export const AUTH_STORAGE_KEY = STORAGE_PREFIX + "auth";

// ── 로그인 유지 ───────────────────────────────────────────────
// 체크하면 세션을 localStorage(브라우저를 꺼도 유지), 아니면 sessionStorage(탭을 닫으면 로그아웃)에 저장해요.
// 체크 상태는 kbo-calendar:remember-me에 저장해요. 카카오 로그인 페이지로 가기 전에 미리 저장해 둬요.
export const getRememberMe = () => readLocal("remember-me") !== false;
export const setRememberMe = (on) => writeLocal("remember-me", !!on);

const stores = () => [globalThis.localStorage, globalThis.sessionStorage].filter(Boolean);

// supabase-js에 넘기는 저장소. 읽을 때는 두 곳을 모두 보고, 쓸 때는 로그인 유지 설정에 맞는 곳에만 써요.
export const authStorage = {
  getItem(key) {
    for (const s of stores()) {
      try {
        const v = s.getItem(key);
        if (v !== null) return v;
      } catch {
        /* blocked */
      }
    }
    return null;
  },
  setItem(key, value) {
    const [local, session] = [globalThis.localStorage, globalThis.sessionStorage];
    const [target, other] = getRememberMe() ? [local, session] : [session, local];
    try {
      target?.setItem(key, value);
      other?.removeItem(key);
    } catch {
      /* blocked */
    }
  },
  removeItem(key) {
    for (const s of stores()) {
      try {
        s.removeItem(key);
      } catch {
        /* blocked */
      }
    }
  },
};

// 기기에 로그인 세션이 남아 있는지만 확인해요(서버 요청 없음).
// 카카오 로그인 후 돌아온 직후(?code=...)도 로그인 진행 중으로 봐요.
export function hasStoredSession() {
  if (authStorage.getItem(AUTH_STORAGE_KEY) !== null) return true;
  try {
    return new URLSearchParams(location.search).has("code");
  } catch {
    return false;
  }
}

// ── 클라이언트 ─────────────────────────────────────────────────
let clientPromise = null;

// 서버가 꺼져 있으면 null. 처음 필요할 때 한 번만 라이브러리를 불러와요(비회원은 불러오지 않음).
export function getSupabase() {
  if (!BACKEND_READY) return Promise.resolve(null);
  clientPromise ??= loadClient().catch((err) => {
    console.warn("Supabase를 불러오지 못했어요", err);
    clientPromise = null;
    return null;
  });
  return clientPromise;
}

async function loadClient() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    console.warn("VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY가 없어요 (.env.example 참고)");
    return null;
  }

  // ▼ 연결하는 날 주석을 풀어요 (npm install @supabase/supabase-js 먼저)
  // const { createClient } = await import("@supabase/supabase-js");
  // return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  //   auth: {
  //     storageKey: AUTH_STORAGE_KEY,
  //     storage: authStorage,
  //     persistSession: true,
  //     autoRefreshToken: true,
  //     detectSessionInUrl: true,
  //     flowType: "pkce",
  //   },
  // });
  // ▲

  return null;
}
