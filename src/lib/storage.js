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
