import { ALL_TEAM_IDS, TEAMS } from "../data/teams.js";

// Several teams can be selected at once.
// 전체: selects every team; pressing it again while every team is selected clears the selection.
// 전체가 켜져 있을 때 한 구단을 누르면 그 구단만 골라져요(CalendarView의 toggleTeam).
// 모든 구단이 한눈에 보이도록 여러 줄로 감싸요. children(저장 버튼 등)은 마지막 줄 오른쪽 끝에 붙어요.
export default function TeamChips({ teams, onToggle, onToggleAll, children }) {
  const all = teams.length === ALL_TEAM_IDS.length;

  return (
    <nav className="teams" aria-label="구단 선택 (여러 개 선택 가능)">
      <button className="chip" aria-pressed={all} onClick={onToggleAll}>
        전체
      </button>
      {TEAMS.map((t) => (
        <button
          key={t.id}
          className="chip"
          aria-pressed={teams.includes(t.id)}
          style={{ "--team": t.color }}
          onClick={() => onToggle(t.id)}
          title={t.name}
        >
          <span className="dot" style={{ background: t.color }} />
          {t.id}
        </button>
      ))}
      {children}
    </nav>
  );
}
