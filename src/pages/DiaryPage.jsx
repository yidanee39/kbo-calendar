import MessagePage from "./MessagePage.jsx";
import { MOODS, moodEmoji } from "../data/moods.js";
import { GAME_BY_KEY, formatDate } from "../lib/schedule.js";
import { BACKEND_READY } from "../lib/supabase.js";
import { useDiaryContext } from "../lib/diaries.jsx";

// 경기기록 모아 보기 (/kbo-calendar/record). 구단 칩과 상관없이 내 기록을 모두 보여 줘요.
export default function DiaryPage({ user, loaded, onNeedLogin }) {
  const { byDate, openForGame } = useDiaryContext();

  if (!BACKEND_READY) return <MessagePage title="경기기록은 준비 중이에요">서버 연결이 끝나면 경기마다 기록을 남길 수 있어요.</MessagePage>;
  if (!user) {
    return (
      <MessagePage title="로그인이 필요해요">
        <button className="link-btn" onClick={() => onNeedLogin("경기기록은 로그인 후 볼 수 있어요.")}>로그인하기</button>
      </MessagePage>
    );
  }

  const list = Object.values(byDate).sort((a, b) => b.game_date.localeCompare(a.game_date));
  const stadium = list.filter((d) => d.watched === "stadium").length;
  const counts = MOODS.map((m) => ({ ...m, n: list.filter((d) => d.mood === m.code).length })).filter((m) => m.n);

  return (
    <main className="diary-page">
      <section className="card diary-summary">
        <div className="stat">
          <b>{list.length}</b>
          <span>작성한 경기</span>
        </div>
        <div className="stat">
          <b>{stadium}</b>
          <span>직관</span>
        </div>
        <div className="mood-counts">
          {counts.length ? counts.map((m) => <span key={m.code} title={m.name}>{m.emoji} {m.n}</span>) : <span className="opt">아직 기록이 없어요</span>}
        </div>
      </section>

      <section className="card">
        {!loaded ? (
          <p className="none">불러오는 중…</p>
        ) : list.length === 0 ? (
          <p className="none">날짜를 누르고 경기 카드의 [✏️ 기록]으로 첫 경기기록을 남겨 보세요.</p>
        ) : (
          <ul className="diary-list">
            {list.map((d) => {
              const game = GAME_BY_KEY.get(d.game_key);
              return (
                <li key={d.game_date}>
                  <button className="diary-item" onClick={() => game && openForGame(game)}>
                    <span className="emoji">{moodEmoji(d.mood)}</span>
                    <span className="diary-main">
                      <span className="diary-head">
                        {formatDate(d.game_date).text} · {game ? `${game.a} vs ${game.h}` : d.game_key}
                        {d.watched === "stadium" && <em> 직관</em>}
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
