import games from "../data/games.json";
import { TEAM_BY_ID, byReading } from "../data/teams.js";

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

// 경기 식별자: 날짜-원정-홈 (예: 2027-03-20-한화-LG)
export const gameKeyOf = (g) => `${g.d}-${g.a}-${g.h}`;
export const GAME_BY_KEY = new Map(games.map((g) => [gameKeyOf(g), g]));

// date key -> games sorted by start time
export const GAMES_BY_DATE = (() => {
  const map = new Map();
  for (const g of games) {
    if (!map.has(g.d)) map.set(g.d, []);
    map.get(g.d).push(g);
  }
  // by start time, then 가나다 order of the home team for games at the same time
  for (const list of map.values())
    list.sort((x, y) => x.t.localeCompare(y.t) || byReading(TEAM_BY_ID[x.h], TEAM_BY_ID[y.h]));
  return map;
})();

export const DATE_KEYS = [...GAMES_BY_DATE.keys()].sort();

// `teams` is an array of selected team ids, or null for 전체 (every team, shown without per-team tags).
// An empty array means no team is selected, so no games are shown.
export const involves = (g, teams) => teams.includes(g.a) || teams.includes(g.h);

export function gamesOn(key, teams) {
  const list = GAMES_BY_DATE.get(key) ?? [];
  return teams ? list.filter((g) => involves(g, teams)) : list;
}

export function gamesOfTeams(teams) {
  return teams ? games.filter((g) => involves(g, teams)) : games;
}

// The selected team a game is shown for: the home team if it is selected, else the away team.
export const focusTeam = (g, teams) => (teams.includes(g.h) ? g.h : g.a);

export const monthHasGames = (m) => DATE_KEYS.some((k) => monthOf(k) === m);

export function defaultDay(month, teams) {
  const today = todayKey();
  if (today.startsWith(String(YEAR)) && monthOf(today) === month) return today;
  return DATE_KEYS.find((k) => monthOf(k) === month && gamesOn(k, teams).length) ?? null;
}

export function initialMonth() {
  const today = todayKey();
  const m = monthOf(today);
  return today.startsWith(String(YEAR)) && MONTHS.includes(m) ? m : MONTHS[0];
}
