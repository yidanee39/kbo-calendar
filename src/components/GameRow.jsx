import { TEAM_BY_ID } from "../data/teams.js";
import { focusTeam, isPreseason } from "../lib/schedule.js";
import { moodEmoji } from "../data/moods.js";
import { useDiaryContext } from "../lib/diaries.jsx";
import { resultOf } from "../lib/results.js";
import { countOf, hasStarted, toKst, useEventContext } from "../lib/events.jsx";

function TeamName({ id, dim }) {
  return (
    <span className={`tn${dim ? " dim" : ""}`}>
      <i style={{ "--team": TEAM_BY_ID[id].color }} />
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

// 그룹의 직관 모임 줄. 모임이 있으면 요약, 없으면 그룹장·매니저에게만 [+ 직관 모임](날짜 카드에서만).
// 취소됐거나 이미 시작한 경기에는 새로 만들 수 없어요.
function EventLine({ game, canAdd }) {
  const { byGame, isMember, canWrite, openForGame } = useEventContext();
  const event = game.ghost ? null : byGame[game.k];
  if (event) {
    const joined = isMember && event.participants?.some((p) => p.me);
    const more = isMember ? [toKst(event.meet_at)?.time, event.meet_place].filter(Boolean) : [];
    return (
      <button className={`event-line${joined ? " joined" : ""}`} onClick={() => openForGame(game)}>
        🏟️ <b>직관 {countOf(event)}/{event.capacity}명</b>
        {joined && <em>참여</em>}
        {more.length > 0 && <span>{more.join(" · ")}</span>}
      </button>
    );
  }
  if (!canAdd || !canWrite || game.ghost || game.status === "cancelled" || hasStarted(game)) return null;
  return (
    <button className="event-add" onClick={() => openForGame(game)} aria-label={`${game.a} vs ${game.h} 직관 모임 만들기`}>
      + 직관 모임
    </button>
  );
}

// 경기 한 줄: 시간, 두 팀(결과가 있으면 vs 대신 점수), 구장, 내 기록, 그룹의 직관 모임. 날짜 카드와 목록이 함께 써요.
// canWrite: 아직 안 쓴 경기에 [✏️] 버튼을 보여 줄지(날짜 카드에서 로그인했을 때).
// 써 둔 경기는 어디서든 이모지가 보이고, 누르면 고칠 수 있어요.
// keepSlot: 같은 날 다른 줄에 버튼이 있으면, 없는 줄도 자리를 비워 구장 글자를 맞춰요.
// inlineMood: 이모지를 오른쪽 끝 대신 구단 이름 옆에 둬요(목록 보기). 구장 위치가 날마다 달라지지 않아요.
export default function GameRow({ game, teams, canWrite = false, keepSlot = false, inlineMood = false }) {
  const { byGame, openForGame } = useDiaryContext();
  const mine = game.ghost ? null : byGame[game.k];
  const writable = canWrite && !game.ghost && game.status !== "cancelled";
  const score = resultOf(game);
  const filtered = teams !== null;
  const team = filtered ? focusTeam(game, teams) : null;
  const both = filtered && teams.includes(game.a) && teams.includes(game.h);
  const recordButton = (mine || writable) && (
    <button
      className={`row-record${mine ? " has" : ""}`}
      onClick={() => openForGame(game)}
      aria-label={`${game.a} vs ${game.h} ${mine ? "기록 보기" : "기록하기"}`}
    >
      {mine ? moodEmoji(mine.mood) : "✏️"}
    </button>
  );
  return (
    <li className={`game${game.status === "cancelled" || game.ghost ? " off" : ""}`}>
      <span className={`time${game.after ? " after" : ""}`}>{game.after ? "1차전 후" : game.t}</span>
      <span className="match">
        <TeamName id={game.a} dim={filtered && !teams.includes(game.a)} />
        {score ? <span className="score">{score.a}:{score.h}</span> : <span className="vs">vs</span>}
        <TeamName id={game.h} dim={filtered && !teams.includes(game.h)} />
        {isPreseason(game) && <span className="dh">시범</span>}
        {game.dh && <span className="dh">DH{game.dh}</span>}
        {inlineMood && recordButton}
        <StatusBadge game={game} />
      </span>
      <span className="park">
        {filtered && (
          <em style={{ "--team": TEAM_BY_ID[team].color }}>
            {both || teams.length > 1 ? `${team} ` : ""}
            {game.h === team ? "홈" : "원정"}
          </em>
        )}
        {game.s}
      </span>
      {!mine && !writable && keepSlot && <span className="row-record empty" />}
      {!inlineMood && recordButton}
      <EventLine game={game} canAdd={!inlineMood} />
    </li>
  );
}
