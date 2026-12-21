import { formatDate, gamesOn } from "../lib/schedule.js";
import GameRow from "./GameRow.jsx";
import { moodEmoji } from "../data/moods.js";
import { useDiaryContext } from "../lib/diaries.jsx";
import { readLocal, writeLocal } from "../lib/storage.js";
import { useState } from "react";

export default function DayDetail({ dateKey, teams }) {
  const { loggedIn, byDate, openForDay } = useDiaryContext();
  // 로그인 전: 버튼 대신 카드 맨 아래에 안내 한 줄. [×]로 닫으면 다시 안 보여요.
  const [hintClosed, setHintClosed] = useState(() => readLocal("record-hint-dismissed") === true);
  const closeHint = () => {
    writeLocal("record-hint-dismissed", true);
    setHintClosed(true);
  };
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
          {active > 0 && loggedIn && (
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
      {!loggedIn && active > 0 && !hintClosed && (
        <p className="record-hint">
          <button className="link-btn" onClick={() => openForDay(dateKey, teams)}>
            ✏️ 로그인하면 이 날의 경기기록을 남길 수 있어요 →
          </button>
          <button className="hint-close" onClick={closeHint} aria-label="안내 닫기">×</button>
        </p>
      )}
    </section>
  );
}
