// Every site under username.github.io shares one localStorage, so every key
// this app writes starts with "kbo-calendar:" to keep it apart from other projects.
export const STORAGE_PREFIX = "kbo-calendar:";

// Read a JSON value saved under "kbo-calendar:<key>". Returns undefined when missing or unreadable.
export function readLocal(key, store = globalThis.localStorage) {
  try {
    const raw = store.getItem(STORAGE_PREFIX + key);
    return raw === null ? undefined : JSON.parse(raw);
  } catch {
    return undefined;
  }
}

export function writeLocal(key, value, store = globalThis.localStorage) {
  try {
    store.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
  } catch {
    /* storage blocked: keep in memory only */
  }
}

export function removeLocal(key, store = globalThis.localStorage) {
  try {
    store.removeItem(STORAGE_PREFIX + key);
  } catch {
    /* storage blocked */
  }
}

// 회원 탈퇴할 때: 이 기기에 남은 내 구단·보기, 로그인 유지 체크, 그룹 사본을 지워요.
// 화면 모드(theme), 룰렛 메뉴(food), 일정 변경·경기 결과 사본(changes, results), 관리 토큰(admin-token)은 회원 정보가 아니라서 남겨요.
export function clearMemberData(store = globalThis.localStorage) {
  try {
    Object.keys(store)
      .filter((k) => k.startsWith(STORAGE_PREFIX))
      .map((k) => k.slice(STORAGE_PREFIX.length))
      .filter((k) => ["teams", "view", "groups", "remember-me"].includes(k) || k.startsWith("group:"))
      .forEach((k) => removeLocal(k, store));
  } catch {
    /* storage blocked */
  }
}
