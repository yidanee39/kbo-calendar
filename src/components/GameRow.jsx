import { TEAM_BY_ID } from "../data/teams.js";
import { focusTeam } from "../lib/schedule.js";
import { moodEmoji } from "../data/moods.js";
import { useDiaryContext } from "../lib/diaries.jsx";

function TeamName({ id, dim }) {
  return (
    <span className={`tn${dim ? " dim" : ""}`}>
      <i style={{ background: TEAM_BY_ID[id].color }} />
      {id}
    </span>
  );
}

const md = (key) => `${Number(key.slice(5, 7))}월 ${Number(key.slice(8, 10))}일`;

// 일정 변경 배지
function StatusBadge({ game }) {
  if (game.ghost) return <span className="badge moved">→ {md(game.to)} {game.toTime} 이동</span>;
  if (game.status === "cancelled") return <span className="badge cancel">{game.reason}</span>;
  if (game.status === "moved") return <span className="badge">일정 변경 · 원래 {md(game.from)}</span>;
  if (game.status === "time") return <span className="badge">시간 변경 · 원래 {game.from}</span>;
  if (game.status === "added") return <span className="badge">추가 편성</span>;
  return null;
}

export default function GameRow({ game, teams }) {
  const { byDate } = useDiaryContext();
  const record = byDate[game.d];
  // 그날 경기기록이 이 경기에 대한 것일 때만 이모지
  const mine = record && !game.ghost && record.game_key === game.k ? record : null;
  const filtered = teams !== null;
  const team = filtered ? focusTeam(game, teams) : null;
  const both = filtered && teams.includes(game.a) && teams.includes(game.h);
  return (
    <li className={`game${game.status === "cancelled" || game.ghost ? " off" : ""}`}>
      <span className={`time${game.after ? " after" : ""}`}>{game.after ? "1차전 후" : game.t}</span>
      <span className="match">
        <TeamName id={game.a} dim={filtered && !teams.includes(game.a)} />
        <span className="vs">vs</span>
        <TeamName id={game.h} dim={filtered && !teams.includes(game.h)} />
        {game.dh && <span className="dh">DH{game.dh}</span>}
        <StatusBadge game={game} />
      </span>
      <span className="park">
        {filtered && (
          <em style={{ color: TEAM_BY_ID[team].color }}>
            {both || teams.length > 1 ? `${team} ` : ""}
            {game.h === team ? "홈" : "원정"}
          </em>
        )}
        {game.s}
      </span>
      <span className="row-mood" aria-label={mine ? "이 경기 기록" : undefined}>{mine ? moodEmoji(mine.mood) : ""}</span>
    </li>
  );
}
