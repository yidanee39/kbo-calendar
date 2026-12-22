import MessagePage from "./MessagePage.jsx";
import { MOODS, moodEmoji } from "../data/moods.js";
import { byRecent, GAME_BY_KEY, formatDate, isPreseason } from "../lib/schedule.js";
import { BACKEND_READY } from "../lib/supabase.js";
import { outcomeFor, resultOf, stadiumRecord } from "../lib/results.js";
import { Link, currentGroup, pathFor, useRoute } from "../lib/router.jsx";
import { useDiaryContext } from "../lib/diaries.jsx";

// 경기기록 모아 보기 (/kbo-calendar/record). 구단 칩과 상관없이 내 기록을 모두 보여 줘요. 직관 승률은 lib/results.js가 계산해요.
export default function DiaryPage({ user, loaded, onNeedLogin }) {
  const { byGame, openForGame } = useDiaryContext();
  const group = currentGroup(useRoute());

  if (!BACKEND_READY) return <MessagePage title="경기기록은 준비 중이에요">서버 연결이 끝나면 경기마다 기록을 남길 수 있어요.</MessagePage>;
  if (!user) {
    return (
      <MessagePage title="로그인이 필요해요">
        <button className="link-btn" onClick={() => onNeedLogin("경기기록은 로그인 후 볼 수 있어요.")}>로그인하기</button>
      </MessagePage>
    );
  }

  const list = Object.values(byGame)
    .map((d) => ({ ...d, game: GAME_BY_KEY.get(d.game_key) }))
    // 기록한 뒤에 일정이 옮겨졌으면 지금 날짜로 보여 줘요.
    .map((d) => ({ ...d, date: d.game?.d ?? d.game_date }))
    .sort(byRecent);
  const stadium = list.filter((d) => d.watched === "stadium").length;
  const record = stadiumRecord(list, GAME_BY_KEY);
  const counts = MOODS.map((m) => ({ ...m, n: list.filter((d) => d.mood === m.code).length })).filter((m) => m.n);

  return (
    <main className="diary-page">
      <p className="info-line">🔒 나만 볼 수 있어요. 그룹 멤버에게도 보이지 않아요.</p>
      <section className="card diary-summary">
        <div className="stat">
          <b>{list.length}</b>
          <span>작성한 경기</span>
        </div>
        <div className="stat">
          <b>{stadium}</b>
          <span>직관</span>
        </div>
        <div className="stat">
          <b>{record.win + record.lose > 0 ? `${record.rate}%` : "–"}</b>
          <span>
            직관 승률 · {record.win}승 {record.draw}무 {record.lose}패{record.preOut > 0 && " (시범 제외)"}
          </span>
        </div>
        <div className="mood-counts">
          {counts.length ? counts.map((m) => <span key={m.code} title={m.name}>{m.emoji} {m.n}</span>) : <span className="opt">아직 기록이 없어요</span>}
        </div>
        {stadium > 0 && (
          <Link to={pathFor({ name: "card" })} state={group ? { group } : null} className="btn card-link">📸 직관 카드 만들기</Link>
        )}
      </section>

      <section className="card">
        {!loaded ? (
          <p className="none">불러오는 중…</p>
        ) : list.length === 0 ? (
          <p className="none">달력에서 날짜를 누르고 경기 옆 ✏️로 첫 경기기록을 남겨 보세요.</p>
        ) : (
          <ul className="diary-list">
            {list.map((d) => {
              const { game } = d;
              const score = resultOf(game);
              const outcome = d.watched === "stadium" ? outcomeFor(game, d.cheer_team) : null;
              return (
                <li key={d.game_key}>
                  <button className="diary-item" onClick={() => game && openForGame(game)}>
                    <span className="emoji">{moodEmoji(d.mood)}</span>
                    <span className="diary-main">
                      <span className="diary-head">
                        {formatDate(d.date).text} · {game ? `${game.a} ${score ? `${score.a}:${score.h}` : "vs"} ${game.h}${game.dh ? ` DH${game.dh}` : ""}${isPreseason(game) ? " (시범)" : ""}` : d.game_key}
                        {d.watched === "stadium" && <em> 직관{outcome && ` ${outcome}`}</em>}
                      </span>
                      {d.content && <span className="diary-snippet">{d.content}</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
