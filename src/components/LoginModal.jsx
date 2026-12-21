import { useState } from "react";
import Modal from "./Modal.jsx";
import { signInWithKakao } from "../lib/auth.js";
import { getRememberMe } from "../lib/supabase.js";

// 카카오 로그인 + 로그인 유지 체크박스
export default function LoginModal({ reason, onClose }) {
  const [remember, setRemember] = useState(getRememberMe);

  return (
    <Modal title="로그인" onClose={onClose}>
      {reason && <p className="modal-text">{reason}</p>}
      <button className="btn kakao" onClick={() => signInWithKakao(remember)}>
        카카오로 로그인
      </button>
      <label className="check">
        <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
        로그인 유지
      </label>
      <p className="modal-hint">카카오 고유 ID만 확인하고, 닉네임·이메일·프로필 사진은 받지 않아요.</p>
    </Modal>
  );
}
