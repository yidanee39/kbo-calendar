import { formatDate, gamesOn } from "../lib/schedule.js";
import GameRow from "./GameRow.jsx";

export default function DayDetail({ dateKey, team }) {
  if (!dateKey) {
    return (
      <section className="card detail">
        <p className="none">날짜를 누르면 그날 경기를 볼 수 있어요.</p>
      </section>
    );
  }

  const list = gamesOn(dateKey, team);
  return (
    <section className="card detail" aria-live="polite">
      <div className="day-title">
        {formatDate(dateKey).text}
        <span>{list.length ? `${list.length}경기` : ""}</span>
      </div>
      {list.length ? (
        <ul className="games">
          {list.map((g) => (
            <GameRow key={g.a + g.h} game={g} team={team} />
          ))}
        </ul>
      ) : (
        <p className="none">{team ? `${team} 경기가 없는 날이에요.` : "경기가 없는 날이에요."}</p>
      )}
    </section>
  );
}
