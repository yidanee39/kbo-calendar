import { TEAM_BY_ID } from "../data/teams.js";
import { GAMES_PER_TEAM, OPENING_DAY, TOTAL_GAMES, formatDate, gamesOfTeams, monthHasGames, monthHasPreseason } from "../lib/schedule.js";

// 달력 아래 안내. 한 줄만 보여 주고, 자세한 설명은 [더 보기]로 펼쳐요.
export default function Notice({ month, teams }) {
  const count = gamesOfTeams(teams).length;
  if (teams && teams.length === 0) {
    return <p className="notice">선택한 구단이 없어요. 위에서 구단을 골라 주세요.</p>;
  }
  const summary = !monthHasGames(month)
    ? `${month}월 경기는 아직 편성되지 않았어요.`
    : !teams
    ? `지금까지 편성된 ${count}경기 (전체 ${TOTAL_GAMES}경기)`
    : `${teams.length === 1 ? TEAM_BY_ID[teams[0]].name : `고른 ${teams.length}개 구단`} ${count}경기 (팀당 총 ${GAMES_PER_TEAM}경기)`;
  return (
    <details className="notice">
      <summary>
        <span>{summary}</span>
      </summary>
      <p>
        {monthHasPreseason(month) && `${formatDate(OPENING_DAY).text} 개막 전 경기는 시범경기예요. 경기 수에는 들어 있지 않아요. `}
        KBO가 2026년 12월 18일 발표한 일정에는 8월 29일까지만 들어 있고, 남은 경기(구단당 9경기)는 우천 취소 경기와
        함께 시즌 중에 따로 편성돼요. 6월~9월 12일 주말·공휴일 경기는 오후 6시에 시작해요. 경기 시간과 일정은 바뀔 수
        있으니{" "}
        <a href="https://www.koreabaseball.com/Schedule/Schedule.aspx" target="_blank" rel="noopener noreferrer">
          KBO 공식 사이트
        </a>
        에서도 확인하세요.
      </p>
    </details>
  );
}
