import { formatDate, gamesOn } from "../lib/schedule.js";
import GameRow from "./GameRow.jsx";
import { moodEmoji } from "../data/moods.js";
import { useDiaryContext } from "../lib/diaries.jsx";

export default function DayDetail({ dateKey, teams }) {
  const { byDate, openForDay } = useDiaryContext();
  if (!dateKey) {
    return (
      <section className="card detail">
        <p className="none">날짜를 누르면 그날 경기를 볼 수 있어요.</p>
      </section>
    );
  }

  const list = gamesOn(dateKey, teams);
  const active = list.filter((g) => !g.ghost && g.status !== "cancelled").length;
  return (
    <section className="card detail" aria-live="polite">
      <div className="day-title">
        {formatDate(dateKey).text}
        <span className="day-meta">
          {active ? `${active}경기` : ""}
          {active > 0 && (
            <button className="record-btn" onClick={() => openForDay(dateKey, teams)}>
              {byDate[dateKey] ? moodEmoji(byDate[dateKey].mood) : "✏️"} 기록
            </button>
          )}
        </span>
      </div>
      {list.length ? (
        <ul className="games">
          {list.map((g) => (
            <GameRow key={g.k + (g.ghost ? "-ghost" : "")} game={g} teams={teams} />
          ))}
        </ul>
      ) : (
        <p className="none">
          {!teams
            ? "경기가 없는 날이에요."
            : teams.length
            ? `${teams.join(", ")} 경기가 없는 날이에요.`
            : "구단을 선택하면 경기가 보여요."}
        </p>
      )}
    </section>
  );
}
