import games from "../data/games.json";
import preseason from "../data/preseason.json"; // 시범경기. 형식은 games.json과 같아요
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
// 연기돼도 바뀌지 않아요(g.k). 일기·직관 모임이 이 값으로 경기를 가리켜요.
export const gameKeyOf = (g) => g.k ?? `${g.d}-${g.a}-${g.h}`;

// 정규시즌 개막일. 원래 편성(key)의 날짜가 이보다 빠른 경기는 모두 시범경기예요.
export const OPENING_DAY = games.reduce((min, g) => (g.d < min ? g.d : min), games[0].d);
export const isPreseason = (g) => !!g && gameKeyOf(g).slice(0, 10) < OPENING_DAY;
// 정규시즌이 시작했는지(기기 시간대와 상관없이 한국 날짜)
export const seasonStarted = (now = new Date()) =>
  new Date(now.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10) >= OPENING_DAY;

const BASE_GAMES = [...preseason, ...games].map((g) => ({ ...g, k: `${g.d}-${g.a}-${g.h}` }));

// 아래 값들은 일정 변경(changes.json)을 반영할 때 다시 만들어져요(live binding).
// 경기 객체에 붙는 필드:
//   status: "cancelled" | "moved" | "time" | "added" | undefined
//   reason: 취소 사유, from: 원래 날짜(이동해 온 경기) 또는 원래 시간(시간 변경), to/toTime: 옮겨 간 날짜·시간(원래 날짜에 남는 표시용)
//   ghost: true면 "→ 이동" 안내만 하는 자리표시 경기(세지 않고 기록·점수·직관 모임도 없음)
//   g: 2면 더블헤더 2차전 지정, dh: 화면에 보일 1차전·2차전 번호(1 | 2), after: true면 시간 대신 "1차전 후"
// 점수는 여기에 없고 src/lib/results.js의 resultOf(game)로 읽어요.
export let ALL_GAMES = BASE_GAMES;
export let GAMES_BY_DATE = new Map();
export let DATE_KEYS = [];
export let GAME_BY_KEY = new Map();

// 기록 최신순. 날짜가 같으면 늦게 시작한 경기, 더블헤더는 2차전이 먼저. 기록에는 { date, game }이 있어야 해요.
const recentKey = ({ date, game }) => `${date} ${game?.after ? "99:99" : game?.t ?? ""} ${game?.dh ?? 0}`;
export const byRecent = (a, b) => recentKey(b).localeCompare(recentKey(a)) || a.game_key.localeCompare(b.game_key);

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
      list.push({ ...g, status: "moved", d: c.d, t: c.t, from: g.d, g: c.g, after: c.after });
    }
  }
  for (const c of changes)
    if (c.status === "added") list.push({ k: c.key, d: c.d, t: c.t, a: c.a, h: c.h, s: c.s, status: "added", g: c.g, after: c.after });
  return markDoubleHeaders(list);
}

// 같은 날 같은 두 팀이 두 번 붙으면 더블헤더: 2차전 표시(g: 2)가 있는 쪽이 DH2, 나머지가 DH1.
const pairKey = (g) => `${g.d}|${[g.a, g.h].sort().join("|")}`;
export function markDoubleHeaders(list) {
  const groups = new Map();
  for (const g of list) {
    if (g.ghost || g.status === "cancelled") continue;
    const k = pairKey(g);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(g);
  }
  for (const games of groups.values()) {
    if (games.length < 2) continue;
    games.sort((x, y) => (x.g ?? 1) - (y.g ?? 1) || x.t.localeCompare(y.t));
    games.forEach((g, i) => (g.dh = i + 1));
  }
  return list;
}

// 그날 같은 두 팀의 열리는 경기가 이미 있는지 (관리 페이지에서 2차전 자동 지정용)
export const hasSameMatchup = (list, d, a, h, exceptKey) =>
  list.some((g) => !g.ghost && g.status !== "cancelled" && g.d === d && g.k !== exceptKey && pairKey(g) === pairKey({ d, a, h }));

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

// 정규시즌에 열리는 경기(시범경기는 144경기에 들지 않아서 빼요)
export function gamesOfTeams(teams) {
  const list = ALL_GAMES.filter((g) => isActive(g) && !isPreseason(g));
  return teams ? list.filter((g) => involves(g, teams)) : list;
}

// The selected team a game is shown for: the home team if it is selected, else the away team.
export const focusTeam = (g, teams) => (teams.includes(g.h) ? g.h : g.a);

export const monthHasPreseason = (m) => ALL_GAMES.some((g) => monthOf(g.d) === m && isPreseason(g));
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
