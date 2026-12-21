import { useEffect, useRef } from "react";
import { ALL_TEAM_IDS, TEAMS } from "../data/teams.js";

// Several teams can be selected at once.
// 전체: selects every team; pressing it again while every team is selected clears the selection.
export default function TeamChips({ teams, onToggle, onToggleAll }) {
  const navRef = useRef(null);
  const all = teams.length === ALL_TEAM_IDS.length;

  useEffect(() => {
    if (teams.length === 1) {
      navRef.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest", inline: "center" });
    }
  }, [teams]);

  return (
    <nav className="teams" aria-label="구단 선택 (여러 개 선택 가능)" ref={navRef}>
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
    </nav>
  );
}
