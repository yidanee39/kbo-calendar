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
    // 모든 항목이 필수예요. 빠진 항목을 한 번에 알려 줘요(좌석은 직관일 때만).
    const missing = [
      !form.game_key && "어떤 경기",
      !form.mood && "오늘의 기분",
      !form.watched && "어디서 봤나요 (직관/집관)",
      form.watched === "stadium" && !form.seat.trim() && "좌석",
      !form.mvp.trim() && "오늘의 MVP",
      !form.content.trim() && "기록 내용",
    ].filter(Boolean);
    if (missing.length) {
      alert(`아래 항목을 입력해 주세요.\n\n${missing.map((m) => `· ${m}`).join("\n")}`);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onSave({
        game_key: form.game_key,
        game_date: date,
        mood: form.mood,
        watched: form.watched,
        seat: form.watched === "stadium" ? form.seat.trim() : null,
        mvp: form.mvp.trim(),
        content: form.content.trim(),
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
    <Modal
      title={`${formatDate(date).text} 경기기록`}
      onClose={onClose}
      actions={
        <>
          {error && <p className="form-error">{error}</p>}
          {existing && (
            <button type="button" className="btn ghost danger" onClick={remove} disabled={busy}>
              삭제
            </button>
          )}
          <button type="button" className="btn ghost" onClick={onClose}>
            취소
          </button>
          <button className="btn primary" form="diary-form" disabled={busy}>
            저장
          </button>
        </>
      }
    >
      <form id="diary-form" className="form" onSubmit={save}>
        {games.length > 1 && (
          <fieldset className="pick">
            <legend>어떤 경기?<span className="req">*</span></legend>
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
          <legend>오늘의 기분<span className="req">*</span></legend>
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
          <legend>어디서 봤나요?<span className="req">*</span></legend>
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
                onClick={() => set({ watched: value })}
              >
                {label}
              </button>
            ))}
          </div>
        </fieldset>

        {form.watched === "stadium" && (
          <label>
            <span>좌석<span className="req">*</span></span>
            <input value={form.seat} onChange={(e) => set({ seat: e.target.value })} maxLength={50} placeholder="예: 1루 응원석 210블록" />
          </label>
        )}

        <label>
          <span>오늘의 MVP<span className="req">*</span></span>
          <input value={form.mvp} onChange={(e) => set({ mvp: e.target.value })} maxLength={20} placeholder="선수 이름" />
        </label>

        <label>
          <span className="label-row">
            <span>기록<span className="req">*</span></span> <span className="opt">{form.content.length}/{MAX_CONTENT}</span>
          </span>
          <textarea
            value={form.content}
            onChange={(e) => set({ content: e.target.value })}
            maxLength={MAX_CONTENT}
            rows={4}
            placeholder="오늘 경기 어땠나요?"
          />
        </label>
      </form>
    </Modal>
  );
}
