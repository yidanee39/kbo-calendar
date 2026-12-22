import { useEffect, useLayoutEffect, useState } from "react";
import MessagePage from "./MessagePage.jsx";
import { useDiaryContext } from "../lib/diaries.jsx";
import { formatDate } from "../lib/schedule.js";
import { BACKEND_READY } from "../lib/supabase.js";
import { Link, currentGroup, pathFor, useRoute } from "../lib/router.jsx";
import { ALL_SEASON, MAX_LINE, cardBlob, cardData, inPeriod, monthsOf, periodName, stadiumDiaries } from "../lib/shareCard.js";

// 아이폰은 [이미지 저장]이 사진 앱이 아니라 파일 앱에 저장돼서 길게 누르는 방법을 알려 줘요.
// (아이패드는 맥이라고 알려 줘서 터치 지원도 함께 봐요)
const IS_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

// 직관 카드 만들기 (/kbo-calendar/card). 내 직관 기록으로 이미지를 만들어 저장하거나 다른 앱으로 보내요.
export default function CardPage({ user, checking, loaded, onNeedLogin, onTitle }) {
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
        <CardMaker all={all} />
      )}
    </main>
  );
}

function CardMaker({ all }) {
  const [period, setPeriod] = useState(ALL_SEASON);
  const [line, setLine] = useState("");
  const [image, setImage] = useState(null); // { url, file }
  const [error, setError] = useState("");

  const diaries = inPeriod(all, period);
  const withText = diaries.filter((d) => d.content);
  const data = cardData(diaries, period, line);
  const key = JSON.stringify(data);

  // 내용이 바뀔 때마다 이미지를 새로 만들어 둬요. 미리 있어야 버튼을 눌렀을 때 바로 공유 창을 열 수 있어요.
  useEffect(() => {
    let alive = true;
    const timer = setTimeout(() => {
      cardBlob(JSON.parse(key))
        .then((blob) => {
          if (!alive) return;
          const name = `야구달력_직관카드_${periodName(period).replace(/\s/g, "_")}.png`;
          setImage({ url: URL.createObjectURL(blob), file: new File([blob], name, { type: "image/png" }) });
          setError("");
        })
        .catch((err) => alive && setError(err.message));
    }, 150);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [key, period]);
  useEffect(() => () => image && URL.revokeObjectURL(image.url), [image]);

  const canShare = !!image && !!navigator.canShare?.({ files: [image.file] });
  const share = async () => {
    try {
      await navigator.share({ files: [image.file] });
    } catch (err) {
      if (err.name !== "AbortError") setError("공유 창을 열지 못했어요. 이미지를 저장해서 보내 주세요."); // 사용자가 닫은 건 오류가 아니에요
    }
  };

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
        <div className="share-card">
          {image && (
            <img
              src={image.url}
              alt={`${data.period} 직관 카드. ${data.verdict.title}, 직관 ${data.count}번, ${data.record.win}승 ${data.record.draw}무 ${data.record.lose}패`}
            />
          )}
        </div>
        {error && <p className="form-error">{error}</p>}
        <a className={`btn primary share-save${image ? "" : " off"}`} href={image?.url} download={image?.file.name}>
          이미지 저장
        </a>
        {IS_IOS && <p className="modal-hint share-hint">사진 앱에 넣으려면 카드를 길게 눌러 저장하세요.</p>}
        {canShare && (
          <button className="link-btn share-send" onClick={share}>카톡·인스타로 보내기</button>
        )}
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
