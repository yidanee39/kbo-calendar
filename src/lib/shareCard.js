// 직관 카드: 내 직관 기록을 이미지 한 장으로 만들어요. docs/DESIGN.md 13장
// 그림은 이 기기 안에서만 만들고 서버로 보내지 않아요.
import { MOODS } from "../data/moods.js";
import { TEAM_BY_ID } from "../data/teams.js";
import { stadiumRecord } from "./results.js";
import { GAME_BY_KEY, YEAR, byRecent, monthOf } from "./schedule.js";

export const ALL_SEASON = "all";
export const MAX_LINE = 50; // 카드에 넣는 한 줄의 글자 수. 두 줄에 다 들어가는 길이
const MIN_GAMES = 3; // 승패가 난 경기가 이보다 적으면 승률 대신 1~2경기용 판독을 써요

const verdict = (emoji, title, sub) => ({ emoji, title, sub });

// 판독 결과 14가지 중 하나. 위에서부터 먼저 맞는 것을 써요. 승률은 무승부를 뺀 값이에요.
export function verdictOf({ win, draw, lose, rate }) {
  if (draw >= 3 && draw > win && draw > lose) return verdict("🕊️", "평화주의자", "싸우지 말고 사이좋게");
  const games = win + lose;
  if (games === 0) return verdict("🔍", "승요 판독 보류", "첫 결과를 기다리는 중");
  if (games < MIN_GAMES) {
    if (lose === 0) return verdict("🐣", "승요 꿈나무", "시작이 아주 좋아요");
    if (win === 0) return verdict("🩹", "액땜 완료", "이제 이길 일만 남았어요");
    return verdict("🪙", "동전 던지기", "다음 경기가 진짜예요");
  }
  if (lose === 0) return verdict("👑", "무패의 전설", "구단에서 모셔 가야 할 분");
  if (win === 0) return verdict("🌧️", "먹구름을 부르는 자", "이쯤 되면 사랑입니다");
  if (rate >= 80) return verdict("🧚", "인간 승리요정", "이 사람은 꼭 데려가세요");
  if (rate >= 65) return verdict("🍀", "걸어 다니는 네잎클로버", "같이 가면 이길 것 같아요");
  if (rate >= 55) return verdict("😎", "은근한 승요", "티는 안 내지만 꽤 이겨요");
  if (rate >= 45) return verdict("🍗", "반반 치킨", "이길지 질지 아무도 몰라요");
  if (rate >= 35) return verdict("🎢", "희망고문 전문", "이길 듯 말 듯 오늘도 갑니다");
  if (rate >= 20) return verdict("😭", "눈물의 직관러", "그래도 다음 경기에 또 갑니다");
  return verdict("🧂", "소금 뿌리고 입장", "이긴 날을 똑똑히 기억해요");
}

// 직관 기록만, 최신순. 옮겨진 경기는 지금 날짜로 봐요.
export const stadiumDiaries = (byGame) =>
  Object.values(byGame)
    .filter((d) => d.watched === "stadium")
    .map((d) => {
      const game = GAME_BY_KEY.get(d.game_key);
      return { ...d, game, date: game?.d ?? d.game_date };
    })
    .sort(byRecent);

export const monthsOf = (diaries) => [...new Set(diaries.map((d) => monthOf(d.date)))].sort((a, b) => a - b);
export const inPeriod = (diaries, period) => (period === ALL_SEASON ? diaries : diaries.filter((d) => monthOf(d.date) === period));
export const periodName = (period) => (period === ALL_SEASON ? `${YEAR} 시즌` : `${YEAR}년 ${period}월`);

// 가장 많이 나온 값과 횟수. 횟수가 같으면 더 최근 경기에 나온 것(목록이 최신순)
function top(values) {
  const count = new Map();
  for (const v of values) if (v) count.set(v, (count.get(v) ?? 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1])[0] ?? null;
}

// 카드에 들어갈 내용. diaries: 고른 기간의 직관 기록
export function cardData(diaries, period, line = "") {
  const record = stadiumRecord(diaries, GAME_BY_KEY);
  const mood = top(diaries.map((d) => d.mood));
  const team = top(diaries.map((d) => (TEAM_BY_ID[d.cheer_team] ? d.cheer_team : null)));
  const park = top(diaries.map((d) => d.game?.s));
  const m = mood && MOODS.find((x) => x.code === mood[0]);
  return {
    period: periodName(period),
    count: diaries.length,
    record,
    noResult: diaries.length - record.win - record.draw - record.lose,
    verdict: verdictOf(record),
    park: park && `${park[0]} ${park[1]}번`,
    mood: m && `${m.emoji} ${m.name} ${mood[1]}번`,
    team: team && team[0],
    line: line.replace(/\s+/g, " ").trim().slice(0, MAX_LINE),
  };
}

const W = 1080;
const H = 1350; // 인스타그램 세로 사진 비율(4:5)
const NO_TEAM_COLOR = "#85878c"; // 응원한 팀이 없을 때의 배경. 특정 구단이 떠오르지 않는 회색

// 두 색 섞기. 밝은 구단색에서도 흰 글자가 잘 보이게 어두운 색을 섞을 때 써요.
function mix(hex, other, ratio) {
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [a, b] = [rgb(hex), rgb(other)];
  return `rgb(${a.map((v, i) => Math.round(v * (1 - ratio) + b[i] * ratio)).join(",")})`;
}

// 너비에 맞춰 줄을 나눠요. 한글은 어디서나 끊어도 돼서 글자 단위로 나누고, 넘치면 …로 줄여요.
function wrap(ctx, text, width, maxLines) {
  const lines = [""];
  for (const ch of [...text]) {
    const cur = lines[lines.length - 1];
    if (ctx.measureText(cur + ch).width <= width) lines[lines.length - 1] = cur + ch;
    else if (lines.length < maxLines) lines.push(ch.trim());
    else {
      let s = cur;
      while (s && ctx.measureText(`${s}…`).width > width) s = [...s].slice(0, -1).join("");
      lines[lines.length - 1] = `${s}…`;
      break;
    }
  }
  return lines;
}

export function drawCard(canvas, data) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  const family = getComputedStyle(document.body).fontFamily;
  const text = (s, x, y, size, { weight = 400, color = "#fff", align = "center" } = {}) => {
    ctx.font = `${weight} ${size}px ${family}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(s, x, y);
  };
  const base = TEAM_BY_ID[data.team]?.color ?? NO_TEAM_COLOR;
  const shade = data.team ? "#0a1024" : "#1c1d20"; // 회색은 푸른빛이 돌지 않게 무채색으로 어둡게 해요
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, mix(base, shade, 0.2));
  bg.addColorStop(1, mix(base, shade, 0.6));
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  text("야구달력", 70, 112, 42, { weight: 700, align: "left" });
  text(data.period, W - 70, 112, 38, { align: "right" });

  // 흰 판에 들어갈 것에 따라 판 높이를 정하고, 남는 만큼 위 내용을 내려서 가운데를 맞춰요.
  const rows = [["많이 응원한 팀", data.team], ["자주 간 구장", data.park], ["많이 느낀 감정", data.mood]].filter(([, v]) => v);
  const note =
    data.noResult === data.count ? "아직 결과가 나온 경기가 없어요"
    : data.noResult > 0 ? `승률은 결과가 나온 ${data.count - data.noResult}경기로 계산했어요`
    : null;
  const rowsEnd = 238 + rows.length * 66;
  const lineEnd = rowsEnd + (data.line ? 170 : 0);
  const panelH = lineEnd + (note ? 72 : 24);
  const shift = Math.round((660 - panelH) / 2);

  text(data.verdict.emoji, W / 2, 330 + shift, 170);
  // 긴 판독 이름은 카드 폭에 맞게 글자를 줄여요.
  ctx.font = `800 92px ${family}`;
  const titleSize = Math.min(92, Math.floor((92 * (W - 160)) / ctx.measureText(data.verdict.title).width));
  text(data.verdict.title, W / 2, 466 + shift, titleSize, { weight: 800 });
  text(data.verdict.sub, W / 2, 536 + shift, 36, { color: "rgba(255,255,255,.88)" });

  // 흰 판
  const [ink, muted, line] = ["#16181d", "#646b78", "#e4e6eb"];
  const top0 = 590 + shift;
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.roundRect(60, top0, W - 120, panelH, 44);
  ctx.fill();

  const { win, draw, lose, rate } = data.record;
  const decided = win + lose > 0;
  [
    ["직관", `${data.count}번`],
    ["승률", decided ? `${rate}%` : "–"],
    ["승 · 무 · 패", `${win} · ${draw} · ${lose}`],
  ].forEach(([label, value], i) => {
    const x = 60 + ((W - 120) / 6) * (i * 2 + 1);
    // 두 자리 전적도 옆 칸을 침범하지 않게 글자를 줄여요.
    ctx.font = `800 66px ${family}`;
    const size = Math.min(66, Math.floor((66 * 250) / ctx.measureText(value).width));
    text(value, x, top0 + 118, size, { weight: 800, color: ink });
    text(label, x, top0 + 172, 32, { color: muted });
  });

  const rule = (y) => {
    ctx.fillStyle = line;
    ctx.fillRect(110, y, W - 220, 2);
  };
  rule(top0 + 212);
  rows.forEach(([label, value], i) => {
    const y = top0 + 276 + i * 66;
    text(label, 110, y, 34, { color: muted, align: "left" });
    text(value, W - 110, y, 38, { weight: 700, color: ink, align: "right" });
  });

  if (data.line) {
    rule(top0 + rowsEnd);
    ctx.font = `500 38px ${family}`;
    const lines = wrap(ctx, `“${data.line}”`, W - 240, 2);
    const y0 = top0 + rowsEnd + (lines.length > 1 ? 74 : 100);
    lines.forEach((s, i) => text(s, W / 2, y0 + i * 54, 38, { weight: 500, color: ink }));
  }
  if (note) text(note, W / 2, top0 + lineEnd + 36, 26, { color: muted });

  text("yidanee39.github.io/kbo-calendar", W / 2, H - 46, 30, { color: "rgba(255,255,255,.8)" });
}

export function cardBlob(data) {
  const canvas = document.createElement("canvas");
  drawCard(canvas, data);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("이미지를 만들지 못했어요."))), "image/png")
  );
}
