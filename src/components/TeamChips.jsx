import { useEffect, useRef } from "react";
import { TEAMS } from "../data/teams.js";

export default function TeamChips({ team, onChange }) {
  const navRef = useRef(null);

  useEffect(() => {
    navRef.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [team]);

  return (
    <nav className="teams" aria-label="구단 선택" ref={navRef}>
      <button className="chip" aria-pressed={team === ""} onClick={() => onChange("")}>
        전체
      </button>
      {TEAMS.map((t) => (
        <button
          key={t.id}
          className="chip"
          aria-pressed={team === t.id}
          style={{ "--team": t.color }}
          onClick={() => onChange(t.id)}
          title={t.name}
        >
          <span className="dot" style={{ background: t.color }} />
          {t.id}
        </button>
      ))}
    </nav>
  );
}
