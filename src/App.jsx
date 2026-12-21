import { useEffect, useRef, useState } from "react";
import { DEFAULT_COLOR, TEAM_BY_ID, sortTeamIds } from "./data/teams.js";
import { MONTHS, YEAR, defaultDay, initialMonth } from "./lib/schedule.js";
import { downloadIcs } from "./lib/ics.js";
import { migrateLegacyKeys, useStoredState } from "./lib/useStoredState.js";
import TeamChips from "./components/TeamChips.jsx";
import MonthNav from "./components/MonthNav.jsx";
import Calendar from "./components/Calendar.jsx";
import DayDetail from "./components/DayDetail.jsx";
import MonthList from "./components/MonthList.jsx";
import Notice from "./components/Notice.jsx";

migrateLegacyKeys();

// Keep only known team ids, without duplicates, in 가나다 order.
const normalizeTeams = (v) =>
  Array.isArray(v) ? sortTeamIds([...new Set(v.filter((id) => id in TEAM_BY_ID))]) : undefined;
const normalizeView = (v) => (v === "cal" || v === "list" ? v : undefined);

export default function App() {
  const [teams, setTeams] = useStoredState("teams", [], normalizeTeams);
  const [view, setView] = useStoredState("view", "cal", normalizeView);
  const [month, setMonth] = useState(initialMonth);
  const [selected, setSelected] = useState(() => defaultDay(initialMonth(), teams));

  // Page accent: the team's color when exactly one team is selected, otherwise navy.
  useEffect(() => {
    document.documentElement.style.setProperty("--team", teams.length === 1 ? TEAM_BY_ID[teams[0]].color : DEFAULT_COLOR);
  }, [teams]);

  const toggleTeam = (id) =>
    setTeams((cur) => sortTeamIds(cur.includes(id) ? cur.filter((t) => t !== id) : [...cur, id]));

  const goMonth = (delta) => {
    const i = MONTHS.indexOf(month) + delta;
    if (i < 0 || i >= MONTHS.length) return;
    setMonth(MONTHS[i]);
    setSelected(defaultDay(MONTHS[i], teams));
  };

  // swipe left/right on touch screens to change month
  const touch = useRef(null);
  const onTouchStart = (e) => {
    if (e.target.closest(".teams")) return;
    const t = e.touches[0];
    touch.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e) => {
    if (!touch.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touch.current.x;
    const dy = t.clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) goMonth(dx < 0 ? 1 : -1);
  };

  return (
    <div onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <header>
        <div className="head-row">
          <h1>
            {YEAR} KBO 경기 일정<small>정규시즌 · 3월 20일 개막</small>
          </h1>
          {teams.length > 0 && (
            <button className="ics-btn" onClick={() => downloadIcs(teams)}>
              📅 내 캘린더에 추가
            </button>
          )}
        </div>
      </header>

      <main>
        <TeamChips teams={teams} onToggle={toggleTeam} onClear={() => setTeams([])} />

        <div className="bar">
          <MonthNav month={month} onMove={goMonth} />
          <div className="seg" role="group" aria-label="보기 방식">
            <button aria-pressed={view === "cal"} onClick={() => setView("cal")}>달력</button>
            <button aria-pressed={view === "list"} onClick={() => setView("list")}>목록</button>
          </div>
        </div>

        {view === "cal" ? (
          <div className="cal-wrap">
            <section>
              <Calendar month={month} teams={teams} selected={selected} onSelect={setSelected} />
              {teams.length > 0 && (
                <div className="legend">
                  <span><b />홈 경기</span>
                  <span><b className="away" />원정 경기</span>
                </div>
              )}
            </section>
            <DayDetail dateKey={selected} teams={teams} />
          </div>
        ) : (
          <MonthList month={month} teams={teams} />
        )}

        <Notice month={month} teams={teams} />
      </main>
    </div>
  );
}
