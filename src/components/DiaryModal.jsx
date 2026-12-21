import { useState } from "react";
import { involves } from "../lib/schedule.js";
import Modal from "./Modal.jsx";
import { MOODS } from "../data/moods.js";
import { activeGamesOn, formatDate, gameKeyOf } from "../lib/schedule.js";
import { errorMessage } from "../lib/api.js";

const MAX_CONTENT = 1000;

// 경기 일기 쓰기·고치기. 하루에 하나라서 date 기준으로 열려요.
// existing: 그날 써 둔 일기(없으면 null), gameKey: 처음 고를 경기
// teams: 먼저 보여 줄 구단(null이면 전체). 고른 구단 경기가 앞에, 나머지는 "그 밖의 경기"로 접어 둬요.
export default function DiaryModal({ date, gameKey, teams, existing, onSave, onDelete, onClose }) {
  const games = activeGamesOn(date, null);
  const mainGames = teams ? games.filter((g) => involves(g, teams)) : games;
  const otherGames = teams ? games.filter((g) => !involves(g, teams)) : [];
  const first = mainGames[0] ?? games[0];
  const [form, setForm] = useState(() => ({
    game_key: existing?.game_key ?? gameKey ?? (first && gameKeyOf(first)),
    mood: existing?.mood ?? null,
    watched: existing?.watched ?? null,
    seat: existing?.seat ?? "",
    mvp: existing?.mvp ?? "",
    content: existing?.content ?? "",
  }));
  const [showOthers, setShowOthers] = useState(() => otherGames.some((g) => gameKeyOf(g) === (existing?.game_key ?? gameKey)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const save = async (e) => {
    e.preventDefault();
    if (!form.mood) return setError("오늘의 기분을 골라 주세요.");
    setBusy(true);
    setError("");
    try {
      await onSave({
        game_key: form.game_key,
        game_date: date,
        mood: form.mood,
        watched: form.watched,
        seat: form.watched === "stadium" ? form.seat.trim() || null : null,
        mvp: form.mvp.trim() || null,
        content: form.content.trim() || null,
      });
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!confirm("이 경기기록을 지울까요? 되돌릴 수 없어요.")) return;
    setBusy(true);
    try {
      await onDelete(date);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={`${formatDate(date).text} 경기기록`} onClose={onClose}>
      <form className="form diary-form" onSubmit={save}>
        {games.length > 1 && (
          <fieldset className="pick">
            <legend>어떤 경기?</legend>
            <div className="pick-row">
              {[...mainGames, ...(showOthers ? otherGames : [])].map((g) => {
                const key = gameKeyOf(g);
                return (
                  <button
                    type="button"
                    key={key}
                    className="pick-btn"
                    aria-pressed={form.game_key === key}
                    onClick={() => set({ game_key: key })}
                  >
                    {g.a} vs {g.h}
                  </button>
                );
              })}
              {otherGames.length > 0 && !showOthers && (
                <button type="button" className="pick-btn more" onClick={() => setShowOthers(true)}>
                  그 밖의 경기 {otherGames.length} ▾
                </button>
              )}
            </div>
          </fieldset>
        )}

        <fieldset className="pick">
          <legend>오늘의 기분</legend>
          <div className="moods">
            {MOODS.map((m) => (
              <button
                type="button"
                key={m.code}
                className="mood-btn"
                aria-pressed={form.mood === m.code}
                aria-label={m.name}
                onClick={() => set({ mood: m.code })}
              >
                <span className="emoji">{m.emoji}</span>
                <span className="mood-name">{m.name}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="pick">
          <legend>어디서 봤나요?</legend>
          <div className="pick-row">
            {[
              ["stadium", "🏟️ 직관"],
              ["tv", "📺 집관"],
            ].map(([value, label]) => (
              <button
                type="button"
                key={value}
                className="pick-btn"
                aria-pressed={form.watched === value}
                onClick={() => set({ watched: form.watched === value ? null : value })}
              >
                {label}
              </button>
            ))}
          </div>
        </fieldset>

        {form.watched === "stadium" && (
          <label>
            좌석
            <input value={form.seat} onChange={(e) => set({ seat: e.target.value })} maxLength={50} placeholder="예: 1루 응원석 210블록" />
          </label>
        )}

        <label>
          오늘의 MVP
          <input value={form.mvp} onChange={(e) => set({ mvp: e.target.value })} maxLength={20} placeholder="선수 이름" />
        </label>

        <label>
          <span className="label-row">
            기록 <span className="opt">{form.content.length}/{MAX_CONTENT}</span>
          </span>
          <textarea
            value={form.content}
            onChange={(e) => set({ content: e.target.value })}
            maxLength={MAX_CONTENT}
            rows={4}
            placeholder="오늘 경기 어땠나요?"
          />
        </label>

        {error && <p className="form-error">{error}</p>}
        <div className="modal-actions">
          {existing && (
            <button type="button" className="btn ghost danger" onClick={remove} disabled={busy}>
              삭제
            </button>
          )}
          <button type="button" className="btn ghost" onClick={onClose}>
            취소
          </button>
          <button className="btn primary" disabled={busy}>
            저장
          </button>
        </div>
      </form>
    </Modal>
  );
}
