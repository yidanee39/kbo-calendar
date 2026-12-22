import { useState } from "react";
import Modal from "./Modal.jsx";
import { MOODS } from "../data/moods.js";
import { formatDate, gameKeyOf } from "../lib/schedule.js";
import { errorMessage } from "../lib/api.js";

const MAX_CONTENT = 1000;

// 경기기록 쓰기·고치기. 경기당 하나이고 나만 볼 수 있어요.
// existing: 이 경기에 써 둔 기록(없으면 null)
// myTeams: 내 달력에서 고른 구단. 이 경기의 한 팀만 들어 있으면 응원한 팀으로 미리 골라 둬요.
export const NEUTRAL = "none"; // 응원한 팀 없음(중립)
const guessTeam = (game, teams = []) => {
  const mine = [game.a, game.h].filter((t) => teams.includes(t));
  return mine.length === 1 ? mine[0] : null;
};

export default function DiaryModal({ game, myTeams, existing, onSave, onDelete, onClose }) {
  const [form, setForm] = useState(() => ({
    mood: existing?.mood ?? null,
    watched: existing?.watched ?? null,
    seat: existing?.seat ?? "",
    cheer: existing?.cheer_team ?? guessTeam(game, myTeams),
    mvp: existing?.mvp ?? "",
    content: existing?.content ?? "",
  }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const save = async (e) => {
    e.preventDefault();
    // 모든 항목이 필수예요. 빠진 항목을 한 번에 알려 줘요(좌석·응원한 팀은 직관일 때만).
    const missing = [
      !form.mood && "오늘의 기분",
      !form.watched && "어디서 봤나요 (직관/집관)",
      form.watched === "stadium" && !form.seat.trim() && "좌석",
      form.watched === "stadium" && !form.cheer && "응원한 팀",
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
        game_key: gameKeyOf(game),
        game_date: game.d,
        mood: form.mood,
        watched: form.watched,
        seat: form.watched === "stadium" ? form.seat.trim() : null,
        cheer_team: form.watched === "stadium" ? form.cheer : null,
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
      await onDelete(gameKeyOf(game));
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={`${formatDate(game.d).text} ${game.a} vs ${game.h}${game.dh ? ` DH${game.dh}` : ""}`}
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
      <p className="private-note">🔒 나만 보는 기록이에요. 그룹 멤버에게도 보이지 않아요.</p>
      <form id="diary-form" className="form" onSubmit={save}>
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
          <fieldset className="pick">
            <legend>응원한 팀<span className="req">*</span> <span className="opt">직관 승률에 써요</span></legend>
            <div className="pick-row">
              {[[game.a, game.a], [game.h, game.h], [NEUTRAL, "중립"]].map(([value, label]) => (
                <button type="button" key={value} className="pick-btn" aria-pressed={form.cheer === value} onClick={() => set({ cheer: value })}>
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
        )}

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
