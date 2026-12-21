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
      <div className="privacy-note">
        <strong>🔒 개인정보는 저장하지 않아요</strong>
        <p>
          카카오에서는 <b>회원을 구분하는 번호</b>만 받아요. 이름(닉네임)·이메일·프로필 사진·전화번호는 저장하지 않아요.
        </p>
        <p>카카오 화면에 닉네임·프로필 사진 동의가 나오면 선택 항목이에요. 체크를 빼고 진행해도 돼요.</p>
      </div>
    </Modal>
  );
}
