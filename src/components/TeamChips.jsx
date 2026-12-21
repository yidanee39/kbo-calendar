import { useEffect, useRef } from "react";
import { TEAMS } from "../data/teams.js";

// Several teams can be selected at once. 전체 clears the selection.
export default function TeamChips({ teams, onToggle, onClear }) {
  const navRef = useRef(null);

  useEffect(() => {
    if (teams.length === 1) {
      navRef.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest", inline: "center" });
    }
  }, [teams]);

  return (
    <nav className="teams" aria-label="구단 선택 (여러 개 선택 가능)" ref={navRef}>
      <button className="chip" aria-pressed={teams.length === 0} onClick={onClear}>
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
