import { STORAGE_PREFIX, readLocal, writeLocal } from "./storage.js";
import { ALL_TEAM_IDS } from "../data/teams.js";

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
    localStorage.removeItem("kbo-calendar:record-hint-dismissed"); // 이제 안 쓰는 키(아래 sync-dismissed도)
    Object.keys(localStorage)
      .filter((k) => k.startsWith("kbo-calendar:sync-dismissed:"))
      .forEach((k) => localStorage.removeItem(k));
  } catch {
    /* storage blocked */
  }

  // 저장 형식 2: 예전에는 teams가 []이면 "전체"였는데, 이제 []는 "선택 없음"이고 전체는 모든 구단 id예요.
  if (readLocal("version") !== 2) {
    if (Array.isArray(readLocal("teams")) && readLocal("teams").length === 0) writeLocal("teams", ALL_TEAM_IDS);
    writeLocal("version", 2);
  }
}
