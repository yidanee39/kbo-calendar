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

// 경기 식별자: 원래 편성의 날짜-원정-홈 (예: 2027-03-20-한화-LG).
// 연기돼도 바뀌지 않아요(g.k). 일기·직관 일정이 이 값으로 경기를 가리켜요.
export const gameKeyOf = (g) => g.k ?? `${g.d}-${g.a}-${g.h}`;

const BASE_GAMES = games.map((g) => ({ ...g, k: `${g.d}-${g.a}-${g.h}` }));

// 아래 값들은 일정 변경(changes.json)을 반영할 때 다시 만들어져요(live binding).
// 경기 객체에 붙는 필드:
//   status: "cancelled" | "moved" | "time" | "added" | undefined
//   reason: 취소 사유, from: 원래 날짜(이동해 온 경기), to/toTime: 옮겨 간 날짜·시간(원래 날짜에 남는 표시용)
//   ghost: true면 "→ 이동" 안내만 하는 자리표시 경기(세지 않고 일기도 못 씀)
export let ALL_GAMES = BASE_GAMES;
export let GAMES_BY_DATE = new Map();
export let DATE_KEYS = [];
export let GAME_BY_KEY = new Map();

const isActive = (g) => !g.ghost && g.status !== "cancelled";

function index(list) {
  const map = new Map();
  for (const g of list) {
    if (!map.has(g.d)) map.set(g.d, []);
    map.get(g.d).push(g);
  }
  // by start time, then 가나다 order of the home team for games at the same time
  for (const day of map.values())
    day.sort((x, y) => x.t.localeCompare(y.t) || byReading(TEAM_BY_ID[x.h], TEAM_BY_ID[y.h]));
  GAMES_BY_DATE = map;
  DATE_KEYS = [...map.keys()].sort();
  ALL_GAMES = list;
  GAME_BY_KEY = new Map(list.filter((g) => !g.ghost).map((g) => [g.k, g]));
}

// changes(sanitizeChanges() 결과)를 기본 일정에 덮어쓴 경기 목록. 전역 상태는 건드리지 않아요.
export function buildGames(changes = []) {
  const byKey = new Map(changes.filter((c) => c.status !== "added").map((c) => [c.key, c]));
  const list = [];
  for (const g of BASE_GAMES) {
    const c = byKey.get(g.k);
    if (!c) list.push(g);
    else if (c.status === "cancelled") list.push({ ...g, status: "cancelled", reason: c.reason });
    else if (c.status === "time") list.push({ ...g, status: "time", t: c.t, from: g.t });
    else if (c.status === "moved") {
      list.push({ ...g, ghost: true, status: "moved", to: c.d, toTime: c.t });
      list.push({ ...g, status: "moved", d: c.d, t: c.t, from: g.d });
    }
  }
  for (const c of changes) if (c.status === "added") list.push({ k: c.key, d: c.d, t: c.t, a: c.a, h: c.h, s: c.s, status: "added" });
  return list;
}

// 화면 전체에 일정 변경을 반영해요.
export const applyChanges = (changes = []) => index(buildGames(changes));

index(BASE_GAMES);

// `teams` is an array of selected team ids, or null for 전체 (every team, shown without per-team tags).
// An empty array means no team is selected, so no games are shown.
export const involves = (g, teams) => teams.includes(g.a) || teams.includes(g.h);

// 그날 경기 (취소·이동 표시 포함)
export function gamesOn(key, teams) {
  const list = GAMES_BY_DATE.get(key) ?? [];
  return teams ? list.filter((g) => involves(g, teams)) : list;
}

// 실제로 열리는 경기만 (취소·이동 자리표시 제외)
export const activeGamesOn = (key, teams) => gamesOn(key, teams).filter(isActive);

export function gamesOfTeams(teams) {
  const list = ALL_GAMES.filter(isActive);
  return teams ? list.filter((g) => involves(g, teams)) : list;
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
