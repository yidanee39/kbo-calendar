import games from "../data/games.json";

export const YEAR = 2027;
export const MONTHS = [3, 4, 5, 6, 7, 8, 9, 10];
export const DOW = ["일", "월", "화", "수", "목", "금", "토"];
export const TOTAL_GAMES = 720;
export const GAMES_PER_TEAM = 144;

export const pad = (n) => String(n).padStart(2, "0");
export const dateKey = (m, d) => `${YEAR}-${pad(m)}-${pad(d)}`;
export const monthOf = (key) => Number(key.slice(5, 7));

export function todayKey(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function formatDate(key) {
  const [, m, d] = key.split("-").map(Number);
  const weekday = new Date(YEAR, m - 1, d).getDay();
  return { text: `${m}월 ${d}일 (${DOW[weekday]})`, weekday };
}

export const ALL_GAMES = games;

// date key -> games sorted by start time
export const GAMES_BY_DATE = (() => {
  const map = new Map();
  for (const g of games) {
    if (!map.has(g.d)) map.set(g.d, []);
    map.get(g.d).push(g);
  }
  for (const list of map.values()) list.sort((x, y) => x.t.localeCompare(y.t));
  return map;
})();

export const DATE_KEYS = [...GAMES_BY_DATE.keys()].sort();

export const involves = (g, team) => g.a === team || g.h === team;

export function gamesOn(key, team) {
  const list = GAMES_BY_DATE.get(key) ?? [];
  return team ? list.filter((g) => involves(g, team)) : list;
}

export function gamesOfTeam(team) {
  return team ? games.filter((g) => involves(g, team)) : games;
}

export const monthHasGames = (m) => DATE_KEYS.some((k) => monthOf(k) === m);

export function defaultDay(month, team) {
  const today = todayKey();
  if (today.startsWith(String(YEAR)) && monthOf(today) === month) return today;
  return DATE_KEYS.find((k) => monthOf(k) === month && gamesOn(k, team).length) ?? null;
}

export function initialMonth() {
  const today = todayKey();
  const m = monthOf(today);
  return today.startsWith(String(YEAR)) && MONTHS.includes(m) ? m : MONTHS[0];
}
