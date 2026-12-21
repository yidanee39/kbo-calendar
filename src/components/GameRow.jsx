import { TEAM_BY_ID } from "../data/teams.js";
import { focusTeam } from "../lib/schedule.js";

function TeamName({ id, dim }) {
  return (
    <span className={`tn${dim ? " dim" : ""}`}>
      <i style={{ background: TEAM_BY_ID[id].color }} />
      {id}
    </span>
  );
}

export default function GameRow({ game, teams }) {
  const filtered = teams.length > 0;
  const team = filtered ? focusTeam(game, teams) : null;
  const both = filtered && teams.includes(game.a) && teams.includes(game.h);
  return (
    <li className="game">
      <span className="time">{game.t}</span>
      <span className="match">
        <TeamName id={game.a} dim={filtered && !teams.includes(game.a)} />
        <span className="vs">vs</span>
        <TeamName id={game.h} dim={filtered && !teams.includes(game.h)} />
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
    </li>
  );
}
