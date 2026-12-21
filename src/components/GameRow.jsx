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
  const { byDate, openForGame } = useDiaryContext();
  const diary = byDate[game.d];
  const filtered = teams !== null;
  const team = filtered ? focusTeam(game, teams) : null;
  const both = filtered && teams.includes(game.a) && teams.includes(game.h);
  return (
    <li className={`game${game.status === "cancelled" || game.ghost ? " off" : ""}`}>
      <span className="time">{game.t}</span>
      <span className="match">
        <TeamName id={game.a} dim={filtered && !teams.includes(game.a)} />
        <span className="vs">vs</span>
        <TeamName id={game.h} dim={filtered && !teams.includes(game.h)} />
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
      {game.ghost || game.status === "cancelled" ? <span /> : <button
        className={`diary-btn${diary ? " has" : ""}`}
        onClick={() => openForGame(game)}
        aria-label={diary ? "이날 일기 보기" : "일기 쓰기"}
      >
        {diary ? moodEmoji(diary.mood) : "일기"}
      </button>}
    </li>
  );
}
