import { TEAM_BY_ID } from "../data/teams.js";

function TeamName({ id, dim }) {
  return (
    <span className={`tn${dim ? " dim" : ""}`}>
      <i style={{ background: TEAM_BY_ID[id].color }} />
      {id}
    </span>
  );
}

export default function GameRow({ game, team }) {
  return (
    <li className="game">
      <span className="time">{game.t}</span>
      <span className="match">
        <TeamName id={game.a} dim={team && team !== game.a} />
        <span className="vs">vs</span>
        <TeamName id={game.h} dim={team && team !== game.h} />
      </span>
      <span className="park">
        {team && <em>{game.h === team ? "홈" : "원정"}</em>}
        {game.s}
      </span>
    </li>
  );
}
