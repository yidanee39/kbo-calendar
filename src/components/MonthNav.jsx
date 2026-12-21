import { MONTHS, YEAR } from "../lib/schedule.js";

export default function MonthNav({ month, onMove }) {
  return (
    <div className="month-nav">
      <button className="icon-btn" aria-label="이전 달" disabled={month === MONTHS[0]} onClick={() => onMove(-1)}>
        ‹
      </button>
      <h2>
        {YEAR}년 {month}월
      </h2>
      <button className="icon-btn" aria-label="다음 달" disabled={month === MONTHS.at(-1)} onClick={() => onMove(1)}>
        ›
      </button>
    </div>
  );
}
