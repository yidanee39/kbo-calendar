import { useEffect, useRef, useState } from "react";
import { ALL_TEAM_IDS, DEFAULT_COLOR, TEAM_BY_ID, sortTeamIds } from "../data/teams.js";
import { MONTHS, defaultDay, initialMonth } from "../lib/schedule.js";
import TeamChips from "./TeamChips.jsx";
import MonthNav from "./MonthNav.jsx";
import Calendar from "./Calendar.jsx";
import DayDetail from "./DayDetail.jsx";
import MonthList from "./MonthList.jsx";
import Notice from "./Notice.jsx";

// Schedule helpers take null for 전체 (every team selected) and [] for none.
const forDisplay = (teams) => (teams.length === ALL_TEAM_IDS.length ? null : teams);

export const describeTeams = (teams) =>
  teams.length === ALL_TEAM_IDS.length ? "전체 구단" : teams.length === 0 ? "선택한 구단 없음" : teams.join(" · ");

// 보던 달과 날짜. 다른 화면에 갔다 와도 그대로 보여 줘요(새로고침하면 오늘 기준으로 돌아가요).
let lastSeen = null;

// 구단 칩, 월 이동, 달력/목록, 안내 문구. 개인 모드와 그룹 화면이 함께 써요.
//
// settings      : 저장된 값 { teams, view }
// onChange      : 보기(달력/목록)를 바꿀 때. 보기는 바로 저장돼요
// onSaveTeams   : [저장]을 누를 때. 없으면 저장 버튼 없이 화면에서만 바뀌어요(그룹 보기 전용)
// startCollapsed: 저장된 구단이 있으면 칩 줄을 접은 채로 시작
// onShown       : 지금 화면에 보이는 값 { teams, view }를 알려 줘요. [저장]하지 않은 선택도 포함하고, 떠나면 null
// firstVisit    : 구단을 저장한 적이 없으면 true. 칩 줄 위에 무엇을 하면 되는지 한 줄로 알려 줘요
// aboveBar      : 칩 줄 아래에 끼워 넣을 내용 (안내 줄, 그룹 상태 등)
//
// 칩을 누르면 달력은 바로 바뀌고, [저장]을 눌러야 기억돼요. 저장하면 칩 줄이 요약 한 줄로 접히고
// 버튼은 [변경]으로 바뀌어요.
export default function CalendarView({ settings, onChange, onSaveTeams, startCollapsed = false, firstVisit = false, aboveBar, onShown }) {
  const { view } = settings;
  const savedKey = settings.teams.join(",");
  const [draft, setDraft] = useState(settings.teams);
  const [open, setOpen] = useState(!(onSaveTeams && startCollapsed));
  const [saving, setSaving] = useState(false);
  const teams = forDisplay(draft);
  const [month, setMonth] = useState(() => lastSeen?.month ?? initialMonth());
  const [selected, setSelected] = useState(() => (lastSeen ? lastSeen.selected : defaultDay(initialMonth(), teams)));
  useEffect(() => {
    lastSeen = { month, selected };
  }, [month, selected]);

  // 저장된 값이 바뀌면(저장 완료, 계정 설정 불러옴 등) 화면을 그 값으로 맞추고 접힘 상태도 다시 정해요.
  useEffect(() => {
    setDraft(settings.teams);
    setOpen(!(onSaveTeams && startCollapsed));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedKey, startCollapsed]);

  useEffect(() => {
    onShown?.({ teams: draft, view });
    return () => onShown?.(null);
  }, [draft, view, onShown]);

  // Page accent: the team's color when exactly one team is selected, otherwise navy.
  useEffect(() => {
    document.documentElement.style.setProperty("--team", draft.length === 1 ? TEAM_BY_ID[draft[0]].color : DEFAULT_COLOR);
  }, [draft]);

  // 전체가 켜진 상태에서 한 구단을 누르면 그 구단만 골라요(하나만 빠지지 않게).
  const toggleTeam = (id) =>
    setDraft((cur) => {
      if (cur.length === ALL_TEAM_IDS.length) return [id];
      return sortTeamIds(cur.includes(id) ? cur.filter((t) => t !== id) : [...cur, id]);
    });
  const toggleAll = () => setDraft((cur) => (cur.length === ALL_TEAM_IDS.length ? [] : [...ALL_TEAM_IDS]));

  const save = async () => {
    setSaving(true);
    try {
      await onSaveTeams(draft);
      setOpen(false);
    } catch {
      /* 저장 실패: 칩 줄을 펼친 채로 두고, 오류 안내는 부모가 보여 줘요 */
    } finally {
      setSaving(false);
    }
  };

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
      {firstVisit && open && (
        <p className="first-hint">
          {teams?.length ? <>⚾ <b>저장</b>을 누르면 다음에도 이대로 보여요.</> : <>⚾ <b>응원하는 팀</b>을 눌러 보세요.</>}
        </p>
      )}
      {open ? (
        <TeamChips teams={draft} onToggle={toggleTeam} onToggleAll={toggleAll}>
          {onSaveTeams && (
            <button className="bar-btn primary" onClick={save} disabled={saving}>
              저장
            </button>
          )}
        </TeamChips>
      ) : (
        <div className="team-bar collapsed">
          <p className="team-summary">
            {draft.length > 0 && draft.length < ALL_TEAM_IDS.length &&
              draft.map((id) => <i key={id} style={{ "--team": TEAM_BY_ID[id].color }} />)}
            <span>{describeTeams(draft)}</span>
          </p>
          <button className="bar-btn" onClick={() => setOpen(true)}>
            변경
          </button>
        </div>
      )}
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
            {teams?.length > 0 && (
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
