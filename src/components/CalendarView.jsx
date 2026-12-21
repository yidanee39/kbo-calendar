import { useEffect, useRef, useState } from "react";
import { DEFAULT_COLOR, TEAM_BY_ID, sortTeamIds } from "../data/teams.js";
import { MONTHS, defaultDay, initialMonth } from "../lib/schedule.js";
import TeamChips from "./TeamChips.jsx";
import MonthNav from "./MonthNav.jsx";
import Calendar from "./Calendar.jsx";
import DayDetail from "./DayDetail.jsx";
import MonthList from "./MonthList.jsx";
import Notice from "./Notice.jsx";

// 구단 칩, 월 이동, 달력/목록, 안내 문구. 개인 모드와 그룹 화면이 함께 써요.
// settings: { teams, view }   onChange(patch): 값이 바뀔 때
// aboveBar: 칩 줄 아래에 끼워 넣을 내용 (안내 줄, 그룹 상태 등)
export default function CalendarView({ settings, onChange, aboveBar }) {
  const { teams, view } = settings;
  const [month, setMonth] = useState(initialMonth);
  const [selected, setSelected] = useState(() => defaultDay(initialMonth(), teams));

  // Page accent: the team's color when exactly one team is selected, otherwise navy.
  useEffect(() => {
    document.documentElement.style.setProperty("--team", teams.length === 1 ? TEAM_BY_ID[teams[0]].color : DEFAULT_COLOR);
  }, [teams]);

  const toggleTeam = (id) =>
    onChange({ teams: sortTeamIds(teams.includes(id) ? teams.filter((t) => t !== id) : [...teams, id]) });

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
    <main onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <TeamChips teams={teams} onToggle={toggleTeam} onClear={() => onChange({ teams: [] })} />
      {aboveBar}

      <div className="bar">
        <MonthNav month={month} onMove={goMonth} />
        <div className="seg" role="group" aria-label="보기 방식">
          <button aria-pressed={view === "cal"} onClick={() => onChange({ view: "cal" })}>달력</button>
          <button aria-pressed={view === "list"} onClick={() => onChange({ view: "list" })}>목록</button>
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
  );
}
