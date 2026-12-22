// 경기 결과(점수). 일정 변경처럼 공개 저장소 yidanee39/kbo-calendar-data에 있고, 파일은 results.json이에요.
// 관리 페이지(/kbo-calendar/admin)에서 직접 입력해요. 자동으로 받는 스크립트(scripts/fetch-results.mjs)도 같은 파일에 써요.
import { TEAM_BY_ID } from "../data/teams.js";
import { KEY_RE, fetchDataFile } from "./changes.js";
import { isPreseason, seasonStarted } from "./schedule.js";
import { readLocal, writeLocal } from "./storage.js";

export const RESULTS_PATH = "results.json";

// { "version": 1, "updated": "…", "results": { "2027-03-20-한화-LG": { "a": 3, "h": 5 } } }
// key는 game_key(원래 편성 기준), a는 원정 점수, h는 홈 점수
const isScore = (v) => Number.isInteger(v) && v >= 0 && v <= 99;

// 파일 내용을 믿지 않고 하나씩 검사해요. 저장할 때 차이가 작게 key 순서로 정렬해요.
export function sanitizeResults(raw) {
  const src = raw?.results;
  if (!src || typeof src !== "object" || Array.isArray(src)) return {};
  const out = {};
  for (const key of Object.keys(src).sort().slice(0, 1000)) {
    const m = KEY_RE.exec(key);
    const r = src[key];
    if (!m || !(m[2] in TEAM_BY_ID) || !(m[3] in TEAM_BY_ID) || !isScore(r?.a) || !isScore(r?.h)) continue;
    out[key] = { a: r.a, h: r.h };
  }
  return out;
}

let RESULTS = {};
export const applyResults = (results) => {
  RESULTS = results ?? {};
};

export const cachedResults = () => sanitizeResults({ results: readLocal("results") });

// 최신 results.json 받기. 실패하거나 파일이 아직 없으면 null
export async function fetchResults() {
  const json = await fetchDataFile(RESULTS_PATH);
  if (!json) return null;
  const results = sanitizeResults(json);
  writeLocal("results", results);
  return results;
}

// 이 경기의 점수 { a, h }. 아직 없거나 취소된 경기, 옮겨 간 자리표시 경기면 null
export const resultOf = (game) =>
  !game || game.ghost || game.status === "cancelled" ? null : RESULTS[game.k] ?? null;

// team 쪽에서 본 결과: "승" | "패" | "무", 점수가 없거나 그 팀 경기가 아니면 null
export function outcomeFor(game, team) {
  const r = resultOf(game);
  if (!r || (team !== game.a && team !== game.h)) return null;
  const diff = team === game.h ? r.h - r.a : r.a - r.h;
  return diff > 0 ? "승" : diff < 0 ? "패" : "무";
}

// 직관 승률: 직관한 경기 중 응원한 팀과 점수가 있는 경기만 세요. 무승부는 승률에서 빼요(KBO 방식).
// 시범경기는 정규시즌 개막 전까지만 세고, 개막일부터 빼요. preOut: 그래서 빠진 시범경기 수
export function stadiumRecord(diaries, gameByKey) {
  const rec = { win: 0, draw: 0, lose: 0, preOut: 0 };
  const skipPre = seasonStarted();
  for (const d of diaries) {
    if (d.watched !== "stadium") continue;
    const game = gameByKey.get(d.game_key);
    const o = outcomeFor(game, d.cheer_team);
    if (o && skipPre && isPreseason(game)) rec.preOut += 1;
    else if (o) rec[{ 승: "win", 무: "draw", 패: "lose" }[o]] += 1;
  }
  const decided = rec.win + rec.lose;
  return { ...rec, rate: decided ? Math.round((rec.win / decided) * 100) : 0 };
}
