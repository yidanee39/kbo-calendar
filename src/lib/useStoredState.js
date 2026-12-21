import { useEffect, useState } from "react";

// Every site under username.github.io shares one localStorage, so all keys
// this app writes start with "kbo-calendar:" to keep them apart from other projects.
export const STORAGE_PREFIX = "kbo-calendar:";

function read(key) {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key);
    return raw === null ? undefined : JSON.parse(raw);
  } catch {
    return undefined;
  }
}

// useState that remembers its value (as JSON) in localStorage under "kbo-calendar:<key>".
// `normalize` turns a saved value into a valid one, or returns undefined to use `initial`.
export function useStoredState(key, initial, normalize = (v) => v) {
  const [value, setValue] = useState(() => {
    const saved = read(key);
    const valid = saved === undefined ? undefined : normalize(saved);
    return valid === undefined ? initial : valid;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
    } catch {
      /* storage blocked: keep in memory only */
    }
  }, [key, value]);

  return [value, setValue];
}

// One-time move from the keys an earlier version used (kbo27-team, kbo27-view).
export function migrateLegacyKeys() {
  try {
    const team = localStorage.getItem("kbo27-team");
    const view = localStorage.getItem("kbo27-view");
    if (team !== null && localStorage.getItem(STORAGE_PREFIX + "teams") === null) {
      localStorage.setItem(STORAGE_PREFIX + "teams", JSON.stringify(team ? [team] : []));
    }
    if (view !== null && localStorage.getItem(STORAGE_PREFIX + "view") === null) {
      localStorage.setItem(STORAGE_PREFIX + "view", JSON.stringify(view));
    }
    localStorage.removeItem("kbo27-team");
    localStorage.removeItem("kbo27-view");
  } catch {
    /* storage blocked */
  }
}
