import { formatDate, gamesOn } from "../lib/schedule.js";
import GameRow from "./GameRow.jsx";
import { useDiaryContext } from "../lib/diaries.jsx";

export default function DayDetail({ dateKey, teams }) {
  const { loggedIn, askLogin } = useDiaryContext();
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
        <span>{active ? `${active}경기` : ""}</span>
      </div>
      {list.length ? (
        <ul className="games">
          {list.map((g) => (
            <GameRow key={g.k + (g.ghost ? "-ghost" : "")} game={g} teams={teams} canWrite={loggedIn} keepSlot={loggedIn && active > 0} />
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
      {!loggedIn && active > 0 && (
        <p className="record-hint">
          <button className="link-btn" onClick={askLogin}>
            ✏️ 로그인하면 경기마다 기록을 남길 수 있어요 →
          </button>
        </p>
      )}
    </section>
  );
}
