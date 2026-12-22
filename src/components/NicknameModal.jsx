import { useState } from "react";
import Modal from "./Modal.jsx";
import { errorMessage, renameMember } from "../lib/api.js";

// 그룹 안 별명 바꾸기. 내 별명이거나, 그룹장이 다른 멤버의 별명을 바꿀 때 써요.
export default function NicknameModal({ code, userId, nickname, isMe, onDone, onClose }) {
  const [value, setValue] = useState(nickname);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const save = async (e) => {
    e.preventDefault();
    const next = value.trim();
    if (!next) return setError("별명을 입력해 주세요.");
    if (next === nickname) return onClose();
    setBusy(true);
    setError("");
    try {
      await renameMember(code, userId, next);
      onDone();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <Modal
      title={isMe ? "내 별명 바꾸기" : `${nickname} 님 별명 바꾸기`}
      onClose={onClose}
      actions={
        <>
          {error && <p className="form-error">{error}</p>}
          <button type="button" className="btn ghost" onClick={onClose}>취소</button>
          <button className="btn primary" form="nickname-form" disabled={busy}>저장</button>
        </>
      }
    >
      <form id="nickname-form" className="form" onSubmit={save}>
        <label>
          별명
          <input value={value} onChange={(e) => setValue(e.target.value)} maxLength={20} autoComplete="off" />
        </label>
        <p className="modal-hint">이 그룹에서만 쓰는 이름이에요.</p>
      </form>
    </Modal>
  );
}
