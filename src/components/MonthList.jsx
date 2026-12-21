import { DATE_KEYS, formatDate, gamesOn, monthOf } from "../lib/schedule.js";
import GameRow from "./GameRow.jsx";
import { moodEmoji } from "../data/moods.js";
import { useDiaryContext } from "../lib/diaries.jsx";

export default function MonthList({ month, teams }) {
  const { byDate } = useDiaryContext();
  const days = DATE_KEYS.filter((k) => monthOf(k) === month)
    .map((k) => ({ key: k, list: gamesOn(k, teams) }))
    .filter((d) => d.list.length);

  if (!days.length) {
    return (
      <section className="card">
        <p className="none">
          {teams && teams.length === 0 ? "구단을 선택하면 경기가 보여요." : `${month}월에는 아직 편성된 경기가 없어요.`}
        </p>
      </section>
    );
  }

  return (
    <section className="card">
      {days.map(({ key, list }) => {
        const { text, weekday } = formatDate(key);
        return (
          <div className="list-day" key={key}>
            <h3 className={weekday === 0 ? "sun" : weekday === 6 ? "sat" : ""}>
              {text}
              {byDate[key] && <span className="list-mood"> {moodEmoji(byDate[key].mood)}</span>}
            </h3>
            <ul className="games">
              {list.map((g) => (
                <GameRow key={g.k + (g.ghost ? "-ghost" : "")} game={g} teams={teams} />
              ))}
            </ul>
          </div>
        );
      })}
    </section>
  );
}
