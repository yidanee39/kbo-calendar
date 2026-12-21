import { STORAGE_PREFIX } from "./storage.js";

export { STORAGE_PREFIX };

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
