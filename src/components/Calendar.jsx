import { TEAM_BY_ID } from "../data/teams.js";
import { DOW, YEAR, dateKey, gamesOn, todayKey } from "../lib/schedule.js";

function TeamTag({ game, team }) {
  const isHome = game.h === team;
  const opponent = isHome ? game.a : game.h;
  return (
    <div className={`tg${isHome ? "" : " away"}`}>
      {isHome ? "" : "@"}
      {opponent}
      <small>{game.t}</small>
    </div>
  );
}

function DayCell({ day, month, weekday, team, selected, onSelect }) {
  const key = dateKey(month, day);
  const list = gamesOn(key, team);
  const cls = ["cell", weekday === 0 && "sun", weekday === 6 && "sat", key === todayKey() && "today"]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      className={cls}
      aria-selected={selected === key}
      aria-label={`${month}월 ${day}일 ${list.length ? `${list.length}경기` : "경기 없음"}`}
      onClick={() => onSelect(key)}
    >
      <span className="num">{day}</span>
      {list.length > 0 &&
        (team ? (
          list.map((g) => <TeamTag key={g.a + g.h} game={g} team={team} />)
        ) : (
          <>
            <div className="dots">
              {list.map((g) => (
                <i key={g.h} style={{ background: TEAM_BY_ID[g.h].color }} />
              ))}
            </div>
            <div className="cnt">{list.length}경기</div>
          </>
        ))}
    </button>
  );
}

export default function Calendar({ month, team, selected, onSelect }) {
  const firstWeekday = new Date(YEAR, month - 1, 1).getDay();
  const days = new Date(YEAR, month, 0).getDate();
  const trailing = (7 - ((firstWeekday + days) % 7)) % 7;
  const blank = (n, prefix) =>
    Array.from({ length: n }, (_, i) => <div key={prefix + i} className="cell empty" aria-hidden="true" />);

  return (
    <div className="card">
      <div className="grid">
        {DOW.map((d, i) => (
          <div key={d} className={`dow${i === 0 ? " sun" : i === 6 ? " sat" : ""}`}>
            {d}
          </div>
        ))}
        {blank(firstWeekday, "lead")}
        {Array.from({ length: days }, (_, i) => (
          <DayCell
            key={i + 1}
            day={i + 1}
            month={month}
            weekday={(firstWeekday + i) % 7}
            team={team}
            selected={selected}
            onSelect={onSelect}
          />
        ))}
        {blank(trailing, "trail")}
      </div>
    </div>
  );
}
