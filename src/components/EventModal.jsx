import { useState } from "react";
import Modal from "./Modal.jsx";
import { formatDate, gameKeyOf } from "../lib/schedule.js";
import { countOf, fromKst, hasStarted, toKst } from "../lib/events.jsx";
import { deleteEvent, errorMessage, joinEvent, leaveEvent, upsertEvent } from "../lib/api.js";

const titleOf = (g) => `${formatDate(g.d).text} ${g.a} vs ${g.h}${g.dh ? ` DH${g.dh}` : ""}`;

// 직관 모임 보기·참여·만들기·고치기 (그룹 화면). 규칙은 docs/DESIGN.md 11장.
// 참여는 경기 시작 전까지, 참여 취소는 본인만 할 수 있어요.
// event: 이 경기의 모임. 없으면 바로 만들기 화면이에요.
// onChanged: 서버 값이 바뀐 뒤 그룹을 다시 불러와요.
export default function EventModal({ code, game, event, isMember, isPending, canWrite, onJoinGroup, onChanged, onClose }) {
  const [editing, setEditing] = useState(!event);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // 실패해도 다시 불러와요. 그사이 정원이 찼거나 모임이 지워졌을 수 있어요.
  const run = async (action, done) => {
    setBusy(true);
    setError("");
    try {
      await action();
      done?.();
    } catch (err) {
      setError(errorMessage(err));
    }
    await onChanged();
    setBusy(false);
  };

  if (editing || !event) {
    return (
      <EventForm
        game={game}
        event={event}
        busy={busy}
        error={error}
        onSave={(values) => run(() => upsertEvent(code, { gameKey: gameKeyOf(game), ...values }), () => setEditing(false))}
        onDelete={() => {
          if (!confirm("이 직관 모임을 지울까요? 참여 신청도 모두 지워지고 되돌릴 수 없어요.")) return;
          run(() => deleteEvent(event.id), onClose);
        }}
        onCancel={() => (event ? (setError(""), setEditing(false)) : onClose())}
        onClose={onClose}
      />
    );
  }

  const count = countOf(event);
  const people = event.participants ?? [];
  const joined = people.some((p) => p.me);
  const full = count >= event.capacity;
  const cancelled = game.status === "cancelled";
  const over = hasStarted(game);
  const meet = toKst(event.meet_at);
  // 창을 열어 둔 사이에 경기가 시작됐을 수 있어서 누를 때 한 번 더 확인해요.
  const join = () => (hasStarted(game) ? setError("경기가 시작돼서 참여할 수 없어요.") : run(() => joinEvent(event.id)));

  return (
    <Modal
      title={titleOf(game)}
      onClose={onClose}
      actions={
        isMember ? (
          <>
            {error && <p className="form-error">{error}</p>}
            {canWrite && (
              <button type="button" className="btn ghost event-edit" onClick={() => setEditing(true)} disabled={busy}>
                수정
              </button>
            )}
            {joined ? (
              <button type="button" className="btn" onClick={() => run(() => leaveEvent(event.id))} disabled={busy}>
                참여 취소
              </button>
            ) : (
              !cancelled &&
              !over && (
                <button type="button" className="btn primary" onClick={join} disabled={busy || full}>
                  {full ? "정원이 찼어요" : "참여하기"}
                </button>
              )
            )}
          </>
        ) : isPending ? null : (
          <button type="button" className="btn primary" onClick={onJoinGroup}>
            가입 신청
          </button>
        )
      }
    >
      <p className="event-title">🏟️ 직관 모임</p>
      {cancelled && <p className="form-error">{game.reason} 경기예요.</p>}
      {over && !cancelled && <p className="modal-hint">경기 시작 시간이 지나 참여 신청이 끝났어요.</p>}
      <dl className="event-info">
        <dt>경기</dt>
        <dd>
          {game.after ? "1차전 후" : game.t} · {game.s}
        </dd>
        {isMember && (
          <>
            <dt>모이는 시간</dt>
            <dd>
              {meet ? meet.time : "아직 안 정했어요"}
              {meet && meet.date !== game.d && <small> ({formatDate(meet.date).text} 기준 · 경기 날짜가 바뀌었어요)</small>}
            </dd>
            <dt>모이는 장소</dt>
            <dd>{event.meet_place || "아직 안 정했어요"}</dd>
            {event.memo && (
              <>
                <dt>메모</dt>
                <dd className="event-memo">{event.memo}</dd>
              </>
            )}
          </>
        )}
        <dt>참여</dt>
        <dd>
          {count}/{event.capacity}명
          {isMember && people.length > 0 && (
            <ul className="event-people">
              {people.map((p, i) => (
                <li key={i} className={p.me ? "me" : undefined}>
                  {p.nickname}
                  {p.me && " (나)"}
                </li>
              ))}
            </ul>
          )}
        </dd>
      </dl>
      {!isMember && (
        <p className="modal-hint">
          시간·장소와 참여자는 그룹 멤버에게만 보여요.{isPending && " 가입이 승인되면 볼 수 있어요."}
        </p>
      )}
    </Modal>
  );
}

function EventForm({ game, event, busy, error, onSave, onDelete, onCancel, onClose }) {
  const [time, setTime] = useState(toKst(event?.meet_at)?.time ?? "");
  const [place, setPlace] = useState(event?.meet_place ?? "");
  const [capacity, setCapacity] = useState(event ? String(event.capacity) : "");
  const [memo, setMemo] = useState(event?.memo ?? "");
  const [invalid, setInvalid] = useState("");

  const submit = (e) => {
    e.preventDefault();
    const n = Number(capacity);
    if (!Number.isInteger(n) || n < 1 || n > 999) return setInvalid("정원을 1명에서 999명 사이로 입력해 주세요.");
    setInvalid("");
    onSave({ capacity: n, meetAt: fromKst(game.d, time), meetPlace: place.trim() || null, memo: memo.trim() || null });
  };

  return (
    <Modal
      title={titleOf(game)}
      onClose={onClose}
      actions={
        <>
          {(invalid || error) && <p className="form-error">{invalid || error}</p>}
          {event && (
            <button type="button" className="btn ghost danger" onClick={onDelete} disabled={busy}>
              삭제
            </button>
          )}
          <button type="button" className="btn ghost" onClick={onCancel}>
            취소
          </button>
          <button className="btn primary" form="event-form" disabled={busy}>
            {event ? "저장" : "만들기"}
          </button>
        </>
      }
    >
      <p className="event-title">🏟️ 직관 모임 {event ? "고치기" : "만들기"}</p>
      <form id="event-form" className="form" onSubmit={submit} noValidate>
        <label>
          <span>정원<span className="req">*</span></span>
          <input type="text" inputMode="numeric" value={capacity} onChange={(e) => setCapacity(e.target.value.replace(/\D/g, ""))} maxLength={3} placeholder="예: 8" autoComplete="off" />
        </label>
        <label>
          <span>모이는 시간 <span className="opt">경기 {game.after ? "1차전 후" : game.t}</span></span>
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </label>
        <label>
          모이는 장소
          <input value={place} onChange={(e) => setPlace(e.target.value)} maxLength={50} placeholder="예: 1루 매표소 앞" autoComplete="off" />
        </label>
        <label>
          메모
          <textarea value={memo} onChange={(e) => setMemo(e.target.value)} maxLength={200} rows={2} placeholder="예: 표는 각자 예매해요" />
        </label>
      </form>
    </Modal>
  );
}
