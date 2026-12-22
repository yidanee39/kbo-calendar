// API-Sports(야구)에서 KBO 경기 결과를 받아 results.json에 더해요. docs/DESIGN.md 10장
//
// 데이터 저장소(yidanee39/kbo-calendar-data)의 GitHub Actions가 실행해요. 사이트는 이 API를 직접 부르지 않아요.
//   node scripts/fetch-results.mjs check                 2024 시즌으로 키와 데이터 형식 확인(파일은 안 건드림)
//   node scripts/fetch-results.mjs update <데이터 폴더>  어제·오늘(한국 시간) 결과를 <데이터 폴더>/results.json에 추가
//
// 키는 환경 변수 API_SPORTS_KEY로만 받아요. 코드·로그·대화에 쓰지 않아요.
// 무료 요금제는 지금 시즌을 season으로 조회할 수 없어서 날짜로만 조회해요.
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const API = process.env.API_SPORTS_URL ?? "https://v1.baseball.api-sports.io"; // 테스트할 때만 바꿔요
const TEAM_WORDS = { lg: "LG", hanwha: "한화", ssg: "SSG", samsung: "삼성", nc: "NC", kt: "KT", lotte: "롯데", kia: "KIA", doosan: "두산", kiwoom: "키움" };

// "LG Twins" → "LG". 모르는 이름이거나 두 팀이 걸리면 null
export function teamOf(name) {
  const words = String(name ?? "").toLowerCase().split(/[^a-z]+/);
  const hit = [...new Set(words.filter((w) => Object.hasOwn(TEAM_WORDS, w)))];
  return hit.length === 1 ? TEAM_WORDS[hit[0]] : null;
}

// 퓨처스리그(KBO Futures League)는 빼고 KBO 1군만
export const isKbo = (g) => /^kbo( league)?$/i.test(g?.league?.name ?? "") && /korea/i.test(g?.country?.name ?? "");

async function api(route) {
  const res = await fetch(API + route, { headers: { "x-apisports-key": process.env.API_SPORTS_KEY } });
  if (!res.ok) throw new Error(`API-Sports 응답 ${res.status}`);
  const body = await res.json();
  // 한도 초과, 요금제 제한도 200으로 오고 errors에 이유가 있어요.
  const errors = Object.values(body.errors ?? {});
  if (errors.length) throw new Error(`API-Sports 오류: ${errors.join(" / ")}`);
  return body.response ?? [];
}

const isScore = (v) => Number.isInteger(v) && v >= 0 && v <= 99;
const pair = (a, h) => `${a}-${h}`;
const groupBy = (list, key) => {
  const map = new Map();
  for (const x of list) map.set(key(x), [...(map.get(key(x)) ?? []), x]);
  return map;
};

// 하루치 API 경기를 우리 일정과 맞춰서 { game_key: { a, h } }로. 확실하지 않으면 넣지 않고 이유를 notes에 남겨요.
// ours: 그날 열리는 우리 경기(취소·이동 자리표시 제외, 일정 변경 반영)
export function matchResults(apiGames, ours) {
  const results = {};
  const notes = [];
  const theirs = groupBy(apiGames.filter(isKbo).map((g) => ({ ...g, a: teamOf(g.teams?.away?.name), h: teamOf(g.teams?.home?.name) })), (g) => pair(g.a, g.h));
  const mine = groupBy(ours, (g) => pair(g.a, g.h));
  for (const [key, list] of theirs) {
    const games = mine.get(key);
    const finished = list.filter((g) => g.status?.short === "FT");
    if (!games) {
      if (finished.length) notes.push(`우리 일정에 없는 경기: ${key}`);
      continue;
    }
    // 더블헤더는 경기 수가 같을 때만 시작 순서대로 맞춰요.
    if (games.length !== list.length) {
      if (finished.length) notes.push(`경기 수가 달라서 건너뜀: ${key} (API ${list.length}, 일정 ${games.length})`);
      continue;
    }
    const sorted = [...list].sort((x, y) => (x.timestamp ?? 0) - (y.timestamp ?? 0));
    const inOrder = [...games].sort((x, y) => (x.dh ?? 1) - (y.dh ?? 1));
    inOrder.forEach((game, i) => {
      const g = sorted[i];
      if (g.status?.short !== "FT") return;
      const r = { a: g.scores?.away?.total, h: g.scores?.home?.total };
      if (isScore(r.a) && isScore(r.h)) results[game.k] = r;
      else notes.push(`점수가 이상해서 건너뜀: ${game.k}`);
    });
  }
  return { results, notes };
}

// 이미 있는 결과는 덮어쓰지 않아요. 관리 페이지에서 직접 고친 점수가 우선이에요.
export function mergeResults(current, incoming) {
  const added = [];
  const notes = [];
  const results = { ...current };
  for (const [key, r] of Object.entries(incoming)) {
    const old = current[key];
    if (!old) {
      results[key] = r;
      added.push(key);
    } else if (old.a !== r.a || old.h !== r.h) notes.push(`저장된 점수와 달라요(그대로 둠): ${key} 저장 ${old.a}:${old.h}, API ${r.a}:${r.h}`);
  }
  return { results, added, notes };
}

// 한국 날짜. 자정을 넘긴 경기도 받도록 어제와 오늘을 함께 봐요.
export const kstDates = (now = Date.now()) => [-1, 0].map((d) => new Date(now + (9 + d * 24) * 3600e3).toISOString().slice(0, 10));

async function check() {
  const leagues = await api("/leagues?search=KBO");
  const kbo = leagues.find((l) => isKbo({ league: l, country: l.country }));
  if (!kbo) throw new Error(`KBO 리그를 못 찾았어요. 받은 이름: ${leagues.map((l) => l.name).join(", ") || "없음"}`);
  console.log(`KBO 리그 id ${kbo.id}, 시즌 ${(kbo.seasons ?? []).map((s) => s.season).join(", ")}`);
  const games = (await api(`/games?league=${kbo.id}&season=2024&timezone=Asia/Seoul`)).filter(isKbo);
  const names = [...new Set(games.flatMap((g) => [g.teams.home.name, g.teams.away.name]))].sort();
  console.log(`2024 시즌 ${games.length}경기, 상태 ${[...new Set(games.map((g) => g.status?.short))].join(", ")}`);
  names.forEach((n) => console.log(`  ${n} → ${teamOf(n) ?? "모르는 팀"}`));
  console.log("KBO 공식 사이트와 비교할 경기 5개:");
  games.filter((g) => g.status?.short === "FT").slice(0, 5).forEach((g) =>
    console.log(`  ${g.date?.slice(0, 10)} ${teamOf(g.teams.away.name)} ${g.scores?.away?.total}:${g.scores?.home?.total} ${teamOf(g.teams.home.name)}`)
  );
  // 시즌 때 쓸 방식(날짜 조회)이 이 요금제에서 되는지
  const today = await api(`/games?date=${kstDates()[1]}&timezone=Asia/Seoul`);
  console.log(`오늘 날짜 조회 성공 (전 세계 야구 ${today.length}경기)`);
}

async function update(dir) {
  if (!dir) throw new Error("데이터 폴더를 적어 주세요.");
  const readJson = async (name) => {
    try {
      return JSON.parse(await readFile(path.join(dir, name), "utf8"));
    } catch (err) {
      if (err.code === "ENOENT") return null; // 파일이 아직 없음
      throw err; // 내용이 깨졌으면 덮어쓰지 않고 멈춰요
    }
  };
  // 사이트와 같은 코드로 일정 변경을 반영하고 파일을 검사해요.
  const { createServer } = await import("vite");
  const vite = await createServer({
    root: path.dirname(path.dirname(fileURLToPath(import.meta.url))),
    appType: "custom",
    logLevel: "error",
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] }, // 화면용 패키지 검사는 필요 없어요
  });
  try {
    const { buildGames } = await vite.ssrLoadModule("/src/lib/schedule.js");
    const { sanitizeChanges } = await vite.ssrLoadModule("/src/lib/changes.js");
    const { sanitizeResults } = await vite.ssrLoadModule("/src/lib/results.js");
    const games = buildGames(sanitizeChanges(await readJson("changes.json"))).filter((g) => !g.ghost && g.status !== "cancelled");
    const current = sanitizeResults(await readJson("results.json"));

    let incoming = {};
    for (const date of kstDates()) {
      const ours = games.filter((g) => g.d === date);
      // 경기가 없거나 결과가 모두 있는 날은 요청하지 않아요(하루 100번 제한).
      if (!ours.some((g) => !current[g.k])) continue;
      const { results, notes } = matchResults(await api(`/games?date=${date}&timezone=Asia/Seoul`), ours);
      notes.forEach((n) => console.log(`${date} ${n}`));
      incoming = { ...incoming, ...results };
    }
    const merged = mergeResults(current, incoming);
    merged.notes.forEach((n) => console.log(n));
    if (!merged.added.length) return console.log("새 결과가 없어요.");
    const body = { version: 1, updated: new Date().toISOString(), results: sanitizeResults({ results: merged.results }) };
    await writeFile(path.join(dir, "results.json"), JSON.stringify(body, null, 2) + "\n");
    console.log(`결과 ${merged.added.length}경기 추가: ${merged.added.join(", ")}`);
  } finally {
    await vite.close();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [mode, dir] = process.argv.slice(2);
  try {
    if (!process.env.API_SPORTS_KEY) throw new Error("API_SPORTS_KEY가 없어요. 데이터 저장소의 Secrets에 넣어 주세요.");
    if (mode === "check") await check();
    else if (mode === "update") await update(dir);
    else throw new Error("check 또는 update를 적어 주세요.");
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}
