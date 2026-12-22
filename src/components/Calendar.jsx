import { TEAM_BY_ID } from "../data/teams.js";
import { DOW, YEAR, dateKey, focusTeam, gamesOn, isPreseason, monthHasPreseason, todayKey } from "../lib/schedule.js";
import { moodEmoji } from "../data/moods.js";
import { outcomeFor, resultOf } from "../lib/results.js";
import { useDiaryContext } from "../lib/diaries.jsx";
import { useEventContext } from "../lib/events.jsx";

// 한 구단을 볼 때: 상대 팀("@상대"는 원정) + 시작 시간. 결과가 있으면 시간 대신 "승 5:3"(고른 구단 점수가 앞)
// 여러 구단을 볼 때: 구단 이름 + "vs 상대"/"@상대", 그 구단 색으로. 결과가 있으면 "승 상대"
// 전체를 볼 때: 홈 팀 색 점과 경기 수
// 시범경기가 있는 날은 칸 바탕을 연하게 칠하고, 달력 아래에 설명을 붙여요.
// 취소된 경기는 줄을 긋고, 다른 날로 옮겨 간 경기는 "→ 9/14"로 표시해요.
const mmdd = (key) => `${Number(key.slice(5, 7))}/${Number(key.slice(8, 10))}`;
const tagNote = (game) =>
  game.ghost ? `→${mmdd(game.to)}` : game.status === "cancelled" ? game.reason : game.dh === 2 ? "DH2" : null;
const tagClass = (game, isHome) =>
  ["tg", !isHome && "away", game.status === "cancelled" && "cancel", game.ghost && "ghost"].filter(Boolean).join(" ");

// 이모지는 여러 구단을 볼 때 구단 이름 옆에, 한 구단이나 전체를 볼 때 날짜 옆에 나와요.
function TeamTag({ game, teams, mood }) {
  const team = focusTeam(game, teams);
  const isHome = game.h === team;
  const opponent = isHome ? game.a : game.h;
  const score = resultOf(game);
  const outcome = outcomeFor(game, team); // "승" | "패" | "무", 결과가 없으면 null
  const note = tagNote(game);
  if (teams.length === 1) {
    return (
      <div className={tagClass(game, isHome)}>
        <span className="tg-name">
          {isHome ? "" : "@"}
          {opponent}
        </span>
        <small>{score ? `${outcome} ${isHome ? `${score.h}:${score.a}` : `${score.a}:${score.h}`}` : note ?? game.t}</small>
      </div>
    );
  }
  return (
    <div className={tagClass(game, isHome)} style={{ "--team": TEAM_BY_ID[team].color }}>
      <span className="tg-name">{team}</span>
      {mood && <span className="tg-mood">{moodEmoji(mood)}</span>}
      <small>
        {(score ? `${outcome} ${opponent}` : note) ?? (
          <>
            {isHome ? "vs " : "@"}
            {opponent}
          </>
        )}
      </small>
    </div>
  );
}

function DayCell({ day, month, weekday, teams, selected, onSelect }) {
  const key = dateKey(month, day);
  const list = gamesOn(key, teams);
  const active = list.filter((g) => !g.ghost && g.status !== "cancelled");
  const cancelled = list.filter((g) => g.status === "cancelled").length;
  const { byGame } = useDiaryContext();
  const { byGame: events } = useEventContext();
  const meetups = list.filter((g) => !g.ghost && events[g.k]).length; // 그룹의 직관 모임 수. 1개 이상이면 날짜 줄 오른쪽에 🏟️
  const moodOf = (g) => (g.ghost ? null : byGame[g.k]?.mood);
  const moods = list.map(moodOf).filter(Boolean);
  const moodOnDate = moods.length > 0 && !(teams?.length > 1);
  const pre = list.some(isPreseason);
  const cls = ["cell", pre && "pre", weekday === 0 && "sun", weekday === 6 && "sat", key === todayKey() && "today"]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      className={cls}
      aria-selected={selected === key}
      aria-label={`${month}월 ${day}일 ${active.length ? `${pre ? "시범경기 " : ""}${active.length}경기` : "경기 없음"}${cancelled ? ` 취소 ${cancelled}` : ""}${moods.length ? ` 기록 ${moods.length}` : ""}${meetups ? ` 직관 모임 ${meetups}` : ""}`}
      onClick={() => onSelect(key)}
    >
      <span className="cell-top">
        <span className="num">{day}</span>
        {moodOnDate && (
          <span className="cell-mood">
            {moodEmoji(moods[0])}
            {moods.length > 1 && <b>+{moods.length - 1}</b>}
          </span>
        )}
        {meetups > 0 && <span className="cell-event">🏟️</span>}
      </span>
      {list.length > 0 &&
        (teams ? (
          list.map((g) => <TeamTag key={g.k + (g.ghost ? "-ghost" : "")} game={g} teams={teams} mood={moodOf(g)} />)
        ) : (
          <>
            <div className="dots">
              {active.map((g) => (
                <i key={g.k} style={{ background: TEAM_BY_ID[g.h].color }} />
              ))}
            </div>
            <div className="cnt">
              {active.length ? `${active.length}경기` : ""}
              {cancelled ? <span className="cnt-cancel">{active.length ? " · " : ""}취소{cancelled}</span> : null}
            </div>
          </>
        ))}
    </button>
  );
}

export default function Calendar({ month, teams, selected, onSelect }) {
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
            teams={teams}
            selected={selected}
            onSelect={onSelect}
          />
        ))}
        {blank(trailing, "trail")}
      </div>
      {monthHasPreseason(month) && <p className="pre-legend"><i />시범경기</p>}
    </div>
  );
}
