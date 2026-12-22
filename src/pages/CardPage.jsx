import { useLayoutEffect, useState } from "react";
import ShareImage from "../components/ShareImage.jsx";
import MessagePage from "./MessagePage.jsx";
import { useDiaryContext } from "../lib/diaries.jsx";
import { formatDate } from "../lib/schedule.js";
import { BACKEND_READY } from "../lib/supabase.js";
import { Link, currentGroup, pathFor, useRoute } from "../lib/router.jsx";
import { ALL_SEASON, MAX_LINE, cardData, drawCard, inPeriod, monthsOf, periodName, stadiumDiaries } from "../lib/shareCard.js";

// 직관 카드 만들기 (/kbo-calendar/card). 내 직관 기록으로 이미지를 만들어 저장하거나 다른 앱으로 보내요.
export default function CardPage({ user, checking, loaded, myTeams, onNeedLogin, onTitle }) {
  const { byGame } = useDiaryContext();
  const group = currentGroup(useRoute());

  useLayoutEffect(() => {
    onTitle("직관 카드");
    return () => onTitle(null);
  }, [onTitle]);

  if (!BACKEND_READY) return <MessagePage title="직관 카드는 준비 중이에요" />;
  if (!checking && !user) {
    return (
      <MessagePage title="로그인이 필요해요">
        <button className="link-btn" onClick={() => onNeedLogin("직관 카드는 로그인 후 만들 수 있어요.")}>로그인하기</button>
      </MessagePage>
    );
  }
  const all = stadiumDiaries(byGame);
  return (
    <main className="card-page">
      <p className="info-line">
        <Link to={pathFor({ name: "diary" })} state={group ? { group } : null}>← 내 기록으로</Link>
      </p>
      {checking || !loaded ? (
        <p className="none" aria-live="polite">불러오는 중…</p>
      ) : all.length === 0 ? (
        <section className="card">
          <p className="none">아직 직관 기록이 없어요. 경기 옆 ✏️를 누르고 [직관]으로 기록하면 카드를 만들 수 있어요.</p>
        </section>
      ) : (
        <CardMaker all={all} myTeams={myTeams} />
      )}
    </main>
  );
}

function CardMaker({ all, myTeams }) {
  const [period, setPeriod] = useState(ALL_SEASON);
  const [line, setLine] = useState("");

  const diaries = inPeriod(all, period);
  const withText = diaries.filter((d) => d.content);
  const data = cardData(diaries, period, line, myTeams);

  return (
    <>
      <section className="card food-card">
        <div className="pick-row" role="group" aria-label="기간">
          {[ALL_SEASON, ...monthsOf(all)].map((p) => (
            <button key={p} className="pick-btn" aria-pressed={period === p} onClick={() => setPeriod(p)}>
              {p === ALL_SEASON ? "시즌 전체" : `${p}월`}
            </button>
          ))}
        </div>
        <ShareImage
          data={data}
          draw={drawCard}
          name={`직관갈래_직관카드_${periodName(period).replace(/\s/g, "_")}.png`}
          alt={`${data.period} 직관 카드. ${data.verdict.title}, 직관 ${data.count}번, ${data.record.win}승 ${data.record.draw}무 ${data.record.lose}패`}
        />
      </section>

      <section className="card food-card">
        <div className="form">
          <label>
            <span>카드에 넣을 한 줄 <span className="opt">선택</span></span>
            <input value={line} onChange={(e) => setLine(e.target.value)} maxLength={MAX_LINE} placeholder="예: 올해도 잠실에서 울고 웃었다" autoComplete="off" />
          </label>
          {withText.length > 0 && (
            <label>
              내 기록에서 가져오기
              <select value="" onChange={(e) => setLine((byKey(withText, e.target.value)?.content ?? "").replace(/\s+/g, " ").slice(0, MAX_LINE))}>
                <option value="" disabled>기록 고르기</option>
                {withText.map((d) => (
                  <option key={d.game_key} value={d.game_key}>
                    {formatDate(d.date).text} {d.content.slice(0, 20)}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <p className="modal-hint">🔒 기록은 나만 볼 수 있어요. 여기 적은 한 줄만 카드에 들어가고, 카드는 이 기기에서만 만들어져요.</p>
      </section>
    </>
  );
}

const byKey = (list, key) => list.find((d) => d.game_key === key);
