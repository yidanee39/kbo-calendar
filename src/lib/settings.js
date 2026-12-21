import { ALL_TEAM_IDS, TEAM_BY_ID, sortTeamIds } from "../data/teams.js";

// The two settings shared by personal mode, the account (user_settings) and groups (group_state).
// teams lists the selected team ids: every id = 전체, [] = none selected (no games shown).
// Nothing saved yet means 전체.
export const DEFAULT_SETTINGS = { teams: ALL_TEAM_IDS, view: "cal" };

// Keep only known team ids, without duplicates, in 가나다 order.
export const normalizeTeams = (v) =>
  Array.isArray(v) ? sortTeamIds([...new Set(v.filter((id) => id in TEAM_BY_ID))]) : undefined;
export const normalizeView = (v) => (v === "cal" || v === "list" ? v : undefined);

// Turn any saved object ({teams, view}) into a complete, valid settings object.
export function normalizeSettings(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  return {
    teams: normalizeTeams(src.teams) ?? DEFAULT_SETTINGS.teams,
    view: normalizeView(src.view) ?? DEFAULT_SETTINGS.view,
  };
}

export const isDefaultSettings = (s) => s.teams.length === ALL_TEAM_IDS.length && s.view === DEFAULT_SETTINGS.view;

export const describeSettings = (s) =>
  `${s.teams.length === ALL_TEAM_IDS.length ? "전체 구단" : s.teams.length ? s.teams.join("·") : "선택한 구단 없음"}, ${
    s.view === "list" ? "목록" : "달력"
  } 보기`;
